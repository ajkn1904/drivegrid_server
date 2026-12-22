import { BookingStatus } from "@prisma/client";
import { z } from "zod";

export const createBookingSchema = z.object({
  vehicleId: z.string().uuid("Invalid vehicle ID"),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  pickupNote: z.string().trim().max(300).optional(),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum([
    BookingStatus.APPROVED,
    BookingStatus.COMPLETED,
    BookingStatus.CANCELLED,
  ]),
  cancelReason: z.string().trim().max(300).optional(),
});

export type TCreateBookingPayload = z.infer<typeof createBookingSchema>;
export type TUpdateBookingStatusPayload = z.infer<typeof updateBookingStatusSchema>;
