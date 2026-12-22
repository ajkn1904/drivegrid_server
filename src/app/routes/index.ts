import { Router } from "express";

export const router = Router();

// Module routes are registered here as each feature module is implemented:
// /auth, /users, /vehicles, /bookings, /payments, /reviews, /dashboard

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "DriveGrid API healthy",
    timeStamp: new Date().toISOString(),
  });
});

export default router;
