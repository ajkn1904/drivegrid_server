import { BookingStatus } from "@prisma/client";
import { StatusCodes } from "http-status-codes";
import AppError from "../../errors/AppError";
import { prisma } from "../../utils/prisma";
import { TCreateReviewPayload } from "./review.validation";

const createReview = async (customerId: string, payload: TCreateReviewPayload) => {
  const booking = await prisma.booking.findUnique({
    where: { id: payload.bookingId },
    select: {
      id: true,
      vehicleId: true,
      customerId: true,
      status: true,
      review: { select: { id: true } },
    },
  });

  if (!booking) {
    throw new AppError(StatusCodes.NOT_FOUND, "Booking not found");
  }

  if (booking.customerId !== customerId) {
    throw new AppError(StatusCodes.FORBIDDEN, "You can only review your own booking");
  }

  if (booking.status !== BookingStatus.COMPLETED) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Only completed bookings can be reviewed"
    );
  }

  if (booking.review) {
    throw new AppError(StatusCodes.CONFLICT, "You already reviewed this trip");
  }

  return prisma.$transaction(async (tx) => {
    const review = await tx.review.create({
      data: {
        bookingId: booking.id,
        vehicleId: booking.vehicleId,
        customerId,
        rating: payload.rating,
        comment: payload.comment,
      },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        customer: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    const stats = await tx.review.aggregate({
      where: { vehicleId: booking.vehicleId },
      _avg: { rating: true },
      _count: { _all: true },
    });

    await tx.vehicle.update({
      where: { id: booking.vehicleId },
      data: {
        avgRating: Number((stats._avg.rating || 0).toFixed(2)),
        reviewCount: stats._count._all,
      },
    });

    return review;
  });
};

const getVehicleReviews = async (vehicleId: string) => {
  return prisma.review.findMany({
    where: { vehicleId },
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      customer: { select: { id: true, name: true, avatarUrl: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
};

export const ReviewService = {
  createReview,
  getVehicleReviews,
};
