import { Router } from "express";
import { checkAuth, verifyAdmin } from "../../middlewares/checkAuth";
import { PaymentController } from "./payment.controller";

const router = Router();

router.post("/init/:bookingId", checkAuth(), PaymentController.initPayment);

router.post("/success", PaymentController.handleSuccess);
router.get("/success", PaymentController.handleSuccess);
router.post("/fail", PaymentController.handleFail);
router.get("/fail", PaymentController.handleFail);
router.post("/cancel", PaymentController.handleCancel);
router.get("/cancel", PaymentController.handleCancel);
router.post("/ipn", PaymentController.handleIpn);

router.get("/verify/:transactionId", checkAuth(), PaymentController.getPaymentByTransaction);
router.get("/", verifyAdmin, PaymentController.getAllPayments);

export const PaymentRoutes = router;
