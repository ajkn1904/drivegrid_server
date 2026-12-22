import { Router } from "express";
import { checkAuth, verifyAdmin, verifyOwner } from "../../middlewares/checkAuth";
import { validationRequest } from "../../middlewares/validationRequest";
import { BookingController } from "./booking.controller";
import {
  createBookingSchema,
  updateBookingStatusSchema,
} from "./booking.validation";

const router = Router();

router.post(
  "/",
  checkAuth(),
  validationRequest(createBookingSchema),
  BookingController.createBooking
);
router.get("/my-bookings", checkAuth(), BookingController.getMyBookings);
router.get("/owner-bookings", verifyOwner, BookingController.getOwnerBookings);
router.get("/", verifyAdmin, BookingController.getAllBookings);
router.get("/:id", checkAuth(), BookingController.getBookingById);
router.patch(
  "/:id/status",
  checkAuth(),
  validationRequest(updateBookingStatusSchema),
  BookingController.updateBookingStatus
);

export const BookingRoutes = router;
