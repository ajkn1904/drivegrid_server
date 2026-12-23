import { Router } from "express";
import { multerUpload } from "../../../config/multer.config";
import { verifyOwner } from "../../middlewares/checkAuth";
import { parseMultipartJson } from "../../middlewares/parseMultipartJson";
import { validationRequest } from "../../middlewares/validationRequest";
import { VehicleController } from "./vehicle.controller";
import { createVehicleSchema, updateVehicleSchema } from "./vehicle.validation";

const router = Router();

router.get("/", VehicleController.getAllVehicles);
router.get("/cities", VehicleController.getFilterCities);
router.get("/my-vehicles", verifyOwner, VehicleController.getMyVehicles);
router.get("/:id", VehicleController.getVehicleById);
router.post(
  "/",
  verifyOwner,
  multerUpload.array("images", 6),
  parseMultipartJson,
  validationRequest(createVehicleSchema),
  VehicleController.createVehicle
);
router.patch(
  "/:id",
  verifyOwner,
  multerUpload.array("images", 6),
  parseMultipartJson,
  validationRequest(updateVehicleSchema),
  VehicleController.updateVehicle
);
router.delete("/:id", verifyOwner, VehicleController.deleteVehicle);

export const VehicleRoutes = router;
