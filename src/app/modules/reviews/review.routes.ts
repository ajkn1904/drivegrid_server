import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { validationRequest } from "../../middlewares/validationRequest";
import { ReviewController } from "./review.controller";
import { createReviewSchema } from "./review.validation";

const router = Router();

router.get("/vehicle/:vehicleId", ReviewController.getVehicleReviews);
router.post(
  "/",
  checkAuth(),
  validationRequest(createReviewSchema),
  ReviewController.createReview
);

export const ReviewRoutes = router;
