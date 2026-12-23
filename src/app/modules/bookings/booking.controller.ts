import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import pick from "../../helpers/pick";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { bookingFilterableFields } from "./booking.constant";
import { BookingService } from "./booking.service";

const createBooking = catchAsync(async (req: Request, res: Response) => {
  const result = await BookingService.createBooking(req.user!.userId, req.body);

  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Booking created. Please complete payment to confirm.",
    data: result,
  });
});

const getMyBookings = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query as Record<string, string>, bookingFilterableFields);
  const options = pick(req.query as Record<string, string>, [
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]);
  const result = await BookingService.listBookings(filters, options, {
    customerId: req.user!.userId,
  });

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Your bookings fetched successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getOwnerBookings = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query as Record<string, string>, bookingFilterableFields);
  const options = pick(req.query as Record<string, string>, [
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]);
  const result = await BookingService.listBookings(filters, options, {
    ownerId: req.user!.userId,
  });

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Owner rental requests fetched successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getAllBookings = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query as Record<string, string>, bookingFilterableFields);
  const options = pick(req.query as Record<string, string>, [
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]);
  const result = await BookingService.listBookings(filters, options);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "All bookings fetched successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getBookingById = catchAsync(async (req: Request, res: Response) => {
  const result = await BookingService.getBookingById(String(req.params.id), req.user!);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Booking fetched successfully",
    data: result,
  });
});

const updateBookingStatus = catchAsync(async (req: Request, res: Response) => {
  const result = await BookingService.updateBookingStatus(
    String(req.params.id),
    req.user!,
    req.body
  );

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message:
      result.status === "CANCELLED" && result.paymentStatus === "REFUNDED"
        ? "Booking cancelled and payment refunded"
        : `Booking marked as ${result.status}`,
    data: result,
  });
});

export const BookingController = {
  createBooking,
  getMyBookings,
  getOwnerBookings,
  getAllBookings,
  getBookingById,
  updateBookingStatus,
};
