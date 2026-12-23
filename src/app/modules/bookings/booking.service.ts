import { BookingStatus, PaymentStatus, Prisma, Role } from "@prisma/client";
import { StatusCodes } from "http-status-codes";
import AppError from "../../errors/AppError";
import { IPaginationOptions, paginationHelper } from "../../helpers/paginationHelper";
import { AuthUser } from "../../interfaces";
import { prisma } from "../../utils/prisma";
import {
  ACTIVE_BOOKING_STATUSES,
  bookingListSelect,
  bookingSortableFields,
} from "./booking.constant";
import {
  TCreateBookingPayload,
  TUpdateBookingStatusPayload,
} from "./booking.validation";

interface BookingFilters {
  searchTerm?: string;
  status?: string;
  paymentStatus?: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MAX_RENTAL_DAYS = 60;

function normalizeUtcDate(raw: string, label: string): Date {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(StatusCodes.BAD_REQUEST, `Invalid ${label}`);
  }
  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
  );
}

const createBooking = async (customerId: string, payload: TCreateBookingPayload) => {
  const startDate = normalizeUtcDate(payload.startDate, "start date");
  const endDate = normalizeUtcDate(payload.endDate, "end date");

  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  if (startDate < todayUtc) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Start date cannot be in the past");
  }

  if (endDate < startDate) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "End date must be on or after the start date"
    );
  }

  const totalDays = Math.round((endDate.getTime() - startDate.getTime()) / MS_PER_DAY) + 1;
  if (totalDays > MAX_RENTAL_DAYS) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      `Maximum rental duration is ${MAX_RENTAL_DAYS} days`
    );
  }

  // Serializable transaction prevents concurrent double-booking race conditions
  try {
    return await prisma.$transaction(
      async (tx) => {
        const vehicle = await tx.vehicle.findUnique({
          where: { id: payload.vehicleId },
          select: {
            id: true,
            ownerId: true,
            pricePerDay: true,
            isAvailable: true,
            title: true,
          },
        });

        if (!vehicle) {
          throw new AppError(StatusCodes.NOT_FOUND, "Vehicle not found");
        }

        if (!vehicle.isAvailable) {
          throw new AppError(
            StatusCodes.CONFLICT,
            "This vehicle is currently unavailable for booking"
          );
        }

        if (vehicle.ownerId === customerId) {
          throw new AppError(
            StatusCodes.BAD_REQUEST,
            "You cannot book your own vehicle"
          );
        }

        // Business rule: reject overlapping active bookings (inclusive dates)
        const overlappingBooking = await tx.booking.findFirst({
          where: {
            vehicleId: vehicle.id,
            status: { in: ACTIVE_BOOKING_STATUSES },
            startDate: { lte: endDate },
            endDate: { gte: startDate },
          },
          select: { id: true, startDate: true, endDate: true },
        });

        if (overlappingBooking) {
          throw new AppError(
            StatusCodes.CONFLICT,
            "Selected dates overlap with an existing reservation for this vehicle"
          );
        }

        // Server calculates authoritative price — never trust client totals
        const totalAmount = new Prisma.Decimal(vehicle.pricePerDay).mul(totalDays);

        return tx.booking.create({
          data: {
            vehicleId: vehicle.id,
            customerId,
            ownerId: vehicle.ownerId,
            startDate,
            endDate,
            totalDays,
            totalAmount,
            status: BookingStatus.PENDING,
            paymentStatus: PaymentStatus.UNPAID,
            pickupNote: payload.pickupNote,
          },
          select: bookingListSelect,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "P2034") {
      throw new AppError(
        StatusCodes.CONFLICT,
        "Concurrent booking conflict detected. Please retry."
      );
    }
    throw error;
  }
};

const listBookings = async (
  filters: BookingFilters,
  options: IPaginationOptions,
  scopeWhere: Prisma.BookingWhereInput = {}
) => {
  const { page, limit, skip, sortBy, sortOrder } = paginationHelper.calculatePagination(
    options,
    bookingSortableFields
  );

  const andConditions: Prisma.BookingWhereInput[] = [scopeWhere];

  if (
    filters.status &&
    Object.values(BookingStatus).includes(filters.status as BookingStatus)
  ) {
    andConditions.push({ status: filters.status as BookingStatus });
  }

  if (
    filters.paymentStatus &&
    Object.values(PaymentStatus).includes(filters.paymentStatus as PaymentStatus)
  ) {
    andConditions.push({ paymentStatus: filters.paymentStatus as PaymentStatus });
  }

  if (filters.searchTerm?.trim()) {
    const term = filters.searchTerm.trim();
    andConditions.push({
      OR: [
        { vehicle: { title: { contains: term, mode: "insensitive" } } },
        { vehicle: { plateNumber: { contains: term, mode: "insensitive" } } },
        { customer: { name: { contains: term, mode: "insensitive" } } },
        { customer: { email: { contains: term, mode: "insensitive" } } },
      ],
    });
  }

  const where: Prisma.BookingWhereInput = { AND: andConditions };

  const [data, total] = await prisma.$transaction([
    prisma.booking.findMany({
      where,
      select: bookingListSelect,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
    prisma.booking.count({ where }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    data,
  };
};

const getBookingById = async (id: string, user: AuthUser) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
    select: bookingListSelect,
  });

  if (!booking) {
    throw new AppError(StatusCodes.NOT_FOUND, "Booking not found");
  }

  const isAllowed =
    user.role === Role.ADMIN ||
    booking.customerId === user.userId ||
    booking.ownerId === user.userId;

  if (!isAllowed) {
    throw new AppError(StatusCodes.FORBIDDEN, "You cannot view this booking");
  }

  return booking;
};

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  [BookingStatus.PENDING]: [BookingStatus.CANCELLED],
  [BookingStatus.PAID]: [BookingStatus.APPROVED, BookingStatus.CANCELLED],
  [BookingStatus.APPROVED]: [BookingStatus.COMPLETED, BookingStatus.CANCELLED],
  [BookingStatus.COMPLETED]: [],
  [BookingStatus.CANCELLED]: [],
};

const updateBookingStatus = async (
  id: string,
  user: AuthUser,
  payload: TUpdateBookingStatusPayload
) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
    select: {
      id: true,
      customerId: true,
      ownerId: true,
      status: true,
      paymentStatus: true,
    },
  });

  if (!booking) {
    throw new AppError(StatusCodes.NOT_FOUND, "Booking not found");
  }

  const isAdmin = user.role === Role.ADMIN;
  const isOwner = booking.ownerId === user.userId;
  const isCustomer = booking.customerId === user.userId;

  if (!isAdmin && !isOwner && !isCustomer) {
    throw new AppError(StatusCodes.FORBIDDEN, "You cannot modify this booking");
  }

  // Customers may only cancel their own PENDING or PAID bookings
  if (isCustomer && !isAdmin && !isOwner) {
    if (
      payload.status !== BookingStatus.CANCELLED ||
      !(
        booking.status === BookingStatus.PENDING ||
        booking.status === BookingStatus.PAID
      )
    ) {
      throw new AppError(
        StatusCodes.FORBIDDEN,
        "Customers can only cancel pending or paid bookings"
      );
    }
  }

  if (!ALLOWED_TRANSITIONS[booking.status].includes(payload.status)) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      `Cannot transition booking from ${booking.status} to ${payload.status}`
    );
  }

  if (
    payload.status === BookingStatus.APPROVED &&
    booking.paymentStatus !== PaymentStatus.PAID
  ) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Booking must be paid before it can be approved"
    );
  }

  const shouldRefund =
    payload.status === BookingStatus.CANCELLED &&
    booking.paymentStatus === PaymentStatus.PAID;

  const updatedBooking = await prisma.$transaction(async (tx) => {
    const nextBooking = await tx.booking.update({
      where: { id },
      data: {
        status: payload.status,
        ...(shouldRefund ? { paymentStatus: PaymentStatus.REFUNDED } : {}),
        ...(payload.status === BookingStatus.CANCELLED && payload.cancelReason
          ? { cancelReason: payload.cancelReason }
          : {}),
      },
      select: bookingListSelect,
    });

    if (shouldRefund) {
      await tx.payment.updateMany({
        where: { bookingId: id, status: PaymentStatus.PAID },
        data: { status: PaymentStatus.REFUNDED },
      });
    }

    return nextBooking;
  });

  return updatedBooking;
};

export const BookingService = {
  createBooking,
  listBookings,
  getBookingById,
  updateBookingStatus,
};
