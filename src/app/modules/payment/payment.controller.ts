import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import config from "../../../config";
import pick from "../../helpers/pick";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { PaymentService } from "./payment.service";

const initPayment = catchAsync(async (req: Request, res: Response) => {
  const result = await PaymentService.initPaymentForBooking(
    String(req.params.bookingId),
    req.user!.userId
  );

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Payment session initialized",
    data: result,
  });
});

const handleSuccess = catchAsync(async (req: Request, res: Response) => {
  const transactionId = String(
    req.body?.tran_id || req.query?.transactionId || req.query?.tran_id || ""
  );
  const valId = String(req.body?.val_id || req.query?.val_id || "");

  try {
    await PaymentService.verifyAndConfirmPayment(transactionId, valId);
    return res.redirect(
      `${config.SSL.SSL_SUCCESS_FRONTEND_URL}?transactionId=${encodeURIComponent(
        transactionId
      )}`
    );
  } catch {
    return res.redirect(
      `${config.SSL.SSL_FAIL_FRONTEND_URL}?transactionId=${encodeURIComponent(
        transactionId
      )}`
    );
  }
});

const handleFail = catchAsync(async (req: Request, res: Response) => {
  const transactionId = String(
    req.body?.tran_id || req.query?.transactionId || req.query?.tran_id || ""
  );
  if (transactionId) {
    await PaymentService.markPaymentStatus(transactionId, "FAILED", req.body);
  }

  return res.redirect(
    `${config.SSL.SSL_FAIL_FRONTEND_URL}?transactionId=${encodeURIComponent(
      transactionId
    )}`
  );
});

const handleCancel = catchAsync(async (req: Request, res: Response) => {
  const transactionId = String(
    req.body?.tran_id || req.query?.transactionId || req.query?.tran_id || ""
  );
  if (transactionId) {
    await PaymentService.markPaymentStatus(transactionId, "CANCELLED", req.body);
  }

  return res.redirect(
    `${config.SSL.SSL_CANCEL_FRONTEND_URL}?transactionId=${encodeURIComponent(
      transactionId
    )}`
  );
});

const handleIpn = catchAsync(async (req: Request, res: Response) => {
  const transactionId = String(req.body?.tran_id || "");
  const valId = String(req.body?.val_id || "");
  const status = String(req.body?.status || "");

  if (status === "VALID" || status === "VALIDATED") {
    await PaymentService.verifyAndConfirmPayment(transactionId, valId);
  } else if (status === "FAILED") {
    await PaymentService.markPaymentStatus(transactionId, "FAILED", req.body);
  } else if (status === "CANCELLED") {
    await PaymentService.markPaymentStatus(transactionId, "CANCELLED", req.body);
  }

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "IPN processed",
    data: null,
  });
});

const getPaymentByTransaction = catchAsync(async (req: Request, res: Response) => {
  const result = await PaymentService.getPaymentByTransactionId(
    String(req.params.transactionId),
    req.user!
  );

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Payment details fetched",
    data: result,
  });
});

const getAllPayments = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query as Record<string, string>, ["searchTerm", "status"]);
  const options = pick(req.query as Record<string, string>, [
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]);
  const result = await PaymentService.getAllPayments(filters, options);

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Payments fetched successfully",
    meta: result.meta,
    totalRevenue: result.totalRevenue,
    data: result.data,
  });
});

export const PaymentController = {
  initPayment,
  handleSuccess,
  handleFail,
  handleCancel,
  handleIpn,
  getPaymentByTransaction,
  getAllPayments,
};
