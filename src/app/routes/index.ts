import { Router } from "express";
import { AuthRoutes } from "../modules/auth/auth.routes";
import { UserRoutes } from "../modules/user/user.routes";
import { VehicleRoutes } from "../modules/vehicles/vehicle.routes";
import { BookingRoutes } from "../modules/bookings/booking.routes";
import { PaymentRoutes } from "../modules/payment/payment.routes";
import { ReviewRoutes } from "../modules/reviews/review.routes";
import { DashboardRoutes } from "../modules/dashboard/dashboard.routes";

export const router = Router();

const moduleRoutes = [
  { path: "/auth", route: AuthRoutes },
  { path: "/users", route: UserRoutes },
  { path: "/vehicles", route: VehicleRoutes },
  { path: "/bookings", route: BookingRoutes },
  { path: "/payments", route: PaymentRoutes },
  { path: "/reviews", route: ReviewRoutes },
  { path: "/dashboard", route: DashboardRoutes },
];

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "DriveGrid API healthy",
    timeStamp: new Date().toISOString(),
  });
});

moduleRoutes.forEach(({ path, route }) => {
  router.use(path, route);
});

export default router;
