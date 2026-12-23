import { Router } from "express";
import { multerUpload } from "../../../config/multer.config";
import { checkAuth, verifyAdmin } from "../../middlewares/checkAuth";
import { parseMultipartJson } from "../../middlewares/parseMultipartJson";
import { validationRequest } from "../../middlewares/validationRequest";
import { UserController } from "./user.controller";
import {
  updateProfileSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from "./user.validation";

const router = Router();

router.get("/", verifyAdmin, UserController.getAllUsers);
router.patch(
  "/me",
  checkAuth(),
  multerUpload.single("avatar"),
  parseMultipartJson,
  validationRequest(updateProfileSchema),
  UserController.updateMyProfile
);
router.get("/:id", verifyAdmin, UserController.getUserById);
router.patch(
  "/:id/role",
  verifyAdmin,
  validationRequest(updateUserRoleSchema),
  UserController.changeUserRole
);
router.patch(
  "/:id/status",
  verifyAdmin,
  validationRequest(updateUserStatusSchema),
  UserController.toggleBlockUser
);

export const UserRoutes = router;
