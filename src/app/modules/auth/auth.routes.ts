import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { validationRequest } from "../../middlewares/validationRequest";
import { AuthController } from "./auth.controller";
import { googleLoginSchema, loginSchema, registerSchema } from "./auth.validation";

const router = Router();

router.post("/register", validationRequest(registerSchema), AuthController.register);
router.post("/login", validationRequest(loginSchema), AuthController.login);
router.post("/google", validationRequest(googleLoginSchema), AuthController.googleLogin);
router.post("/refresh-token", AuthController.refreshToken);
router.post("/logout", AuthController.logout);
router.get("/me", checkAuth(), AuthController.getMe);

export const AuthRoutes = router;
