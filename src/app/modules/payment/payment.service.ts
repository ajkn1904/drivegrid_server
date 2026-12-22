import { BookingStatus, PaymentStatus, Prisma, Role } from "@prisma/client";
import { StatusCodes } from "http-status-codes";
import AppError from "../../errors/AppError";
import { IPaginationOptions, paginationHelper } from "../../helpers/paginationHelper";
import { AuthUser } from "../../interfaces";
import { getTransactionId } from "../../utils/getTransactionId";
import { prisma } from "../../utils/prisma";
import { SSLService } from "../sslCommerz/sslCommerz.service";

const paymentSortableFields = ["createdAt", "amount", "status", "paidAt"] as const;

const initPaymentForBooking = async (bookingId: string, userId: string) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      customer: { select: { id: true, name: true, email: true, phone: true } },
      vehicle: { select: { title: true, address: true, city: true } },
      payment: true,
    },
  });

  if (!booking) {
    throw new AppError(StatusCodes.NOT_FOUND, "Booking not found");
  }

  if (booking.customerId !== userId) {
    throw new AppError(StatusCodes.FORBIDDEN, "You can only pay for your own bookings");
  }

  if (booking.status === BookingStatus.CANCELLED) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Cannot pay for a cancelled booking");
  }

  if (booking.paymentStatus === PaymentStatus.PAID) {
    throw new AppError(StatusCodes.CONFLICT, "This booking is already paid");
  }

  const transactionId = getTransactionId();

  const payment = booking.payment
    ? await prisma.payment.update({
        where: { id: booking.payment.id },
        data: {
          transactionId,
          amount: booking.totalAmount,
          status: PaymentStatus.UNPAID,
          paymentGatewayData: Prisma.DbNull,
        },
      })
    : await prisma.payment.create({
        data: {
          bookingId: booking.id,
          customerId: booking.customerId,
          transactionId,
          amount: booking.totalAmount,
          currency: "BDT",
          status: PaymentStatus.UNPAID,
          gatewayName: "SSLCOMMERZ",
        },
      });

  const paymentUrl = await SSLService.initPayment({
    amount: Number(payment.amount),
    transactionId: payment.transactionId,
    customerName: booking.customer.name,
    customerEmail: booking.customer.email,
    customerPhone: booking.customer.phone || "01700000000",
    customerAddress: booking.vehicle.address,
    customerCity: booking.vehicle.city,
    productName: booking.vehicle.title,
  });

  return {
    paymentUrl,
    transactionId: payment.transactionId,
  };
};

const verifyAndConfirmPayment = async (transactionId: string, valId?: string) => {
  const payment = await prisma.payment.findUnique({
    where: { transactionId },
    select: { id: true, bookingId: true, amount: true, status: true },
  });

  if (!payment) {
    throw new AppError(StatusCodes.NOT_FOUND, "Payment record not found");
  }

  // Idempotent guard if IPN and success redirect both hit
  if (payment.status === PaymentStatus.PAID) {
    return { alreadyPaid: true, transactionId };
  }

  if (!valId) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Missing payment validation ID");
  }

  // Server-to-server verification directly with SSLCommerz validator API
  const validation = await SSLService.validatePayment(valId);
  const validStatus =
    validation.status === "VALID" || validation.status === "VALIDATED";
  const matchedTranId = validation.tran_id === transactionId;
  const paidAmount = Number(validation.amount || 0);
  const expectedAmount = Number(payment.amount);
  const matchedAmount = Math.abs(paidAmount - expectedAmount) < 0.01;

  if (!validStatus || !matchedTranId || !matchedAmount) {
    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.FAILED,
          paymentGatewayData: validation as Prisma.InputJsonValue,
        },
      }),
      prisma.booking.update({
        where: { id: payment.bookingId },
        data: { paymentStatus: PaymentStatus.FAILED },
      }),
    ]);

    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Payment verification failed with gateway"
    );
  }

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.PAID,
        paidAt: new Date(),
        paymentGatewayData: validation as Prisma.InputJsonValue,
      },
    }),
    prisma.booking.update({
      where: { id: payment.bookingId },
      data: {
        status: BookingStatus.PAID,
        paymentStatus: PaymentStatus.PAID,
      },
    }),
  ]);

  return { alreadyPaid: false, transactionId };
};

const markPaymentStatus = async (
  transactionId: string,
  targetStatus: "FAILED" | "CANCELLED",
  gatewayData?: Record<string, unknown>
) => {
  const payment = await prisma.payment.findUnique({
    where: { transactionId },
    select: { id: true, bookingId: true, status: true },
  });

  if (!payment || payment.status === PaymentStatus.PAID) {
    return;
  }

  const nextStatus =
    targetStatus === "FAILED" ? PaymentStatus.FAILED : PaymentStatus.CANCELLED;

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: nextStatus,
        ...(gatewayData ? { paymentGatewayData: gatewayData as Prisma.InputJsonValue } : {}),
      },
    }),
    prisma.booking.update({
      where: { id: payment.bookingId },
      data: { paymentStatus: nextStatus },
    }),
  ]);
};

const getPaymentByTransactionId = async (transactionId: string, user: AuthUser) => {
  const payment = await prisma.payment.findUnique({
    where: { transactionId },
    include: {
      booking: {
        select: {
          id: true,
          startDate: true,
          endDate: true,
          totalDays: true,
          status: true,
          ownerId: true,
          vehicle: { select: { id: true, title: true, city: true, plateNumber: true } },
        },
      },
    },
  });

  if (!payment) {
    throw new AppError(StatusCodes.NOT_FOUND, "Payment record not found");
  }

  const allowed =
    user.role === Role.ADMIN ||
    payment.customerId === user.userId ||
    payment.booking.ownerId === user.userId;

  if (!allowed) {
    throw new AppError(StatusCodes.FORBIDDEN, "You cannot view this payment");
  }

  return payment;
};

const getAllPayments = async (
  filters: { searchTerm?: string; status?: string },
  options: IPaginationOptions
) => {
  const { page, limit, skip, sortBy, sortOrder } = paginationHelper.calculatePagination(
    options,
    paymentSortableFields
  );

  const andConditions: Prisma.PaymentWhereInput[] = [];

  if (
    filters.status &&
    Object.values(PaymentStatus).includes(filters.status as PaymentStatus)
  ) {
    andConditions.push({ status: filters.status as PaymentStatus });
  }

  if (filters.searchTerm?.trim()) {
    const term = filters.searchTerm.trim();
    andConditions.push({
      OR: [
        { transactionId: { contains: term, mode: "insensitive" } },
        { customer: { email: { contains: term, mode: "insensitive" } } },
        { customer: { name: { contains: term, mode: "insensitive" } } },
      ],
    });
  }

  const where: Prisma.PaymentWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const [data, total, paidAgg] = await prisma.$transaction([
    prisma.payment.findMany({
      where,
      select: {
        id: true,
        transactionId: true,
        amount: true,
        currency: true,
        status: true,
        gatewayName: true,
        paidAt: true,
        createdAt: true,
        customer: { select: { id: true, name: true, email: true } },
        booking: {
          select: {
            id: true,
            status: true,
            vehicle: { select: { title: true, plateNumber: true } },
          },
        },
      },
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
    prisma.payment.count({ where }),
    prisma.payment.aggregate({
      where: { status: PaymentStatus.PAID },
      _sum: { amount: true },
    }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    totalRevenue: Number(paidAgg._sum.amount || 0),
    data,
  };
};

export const PaymentService = {
  initPaymentForBooking,
  verifyAndConfirmPayment,
  markPaymentStatus,
  getPaymentByTransactionId,
  getAllPayments,
};
