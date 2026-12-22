import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { DashboardController } from "./dashboard.controller";

const router = Router();

router.get("/overview", checkAuth(), DashboardController.getOverview);

export const DashboardRoutes = router;
