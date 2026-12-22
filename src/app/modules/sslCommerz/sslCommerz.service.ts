import axios from "axios";
import { StatusCodes } from "http-status-codes";
import config from "../../../config";
import AppError from "../../errors/AppError";
import {
  ISSLCommerzInitPayload,
  ISSLCommerzValidationResult,
} from "./sslCommerz.interface";

const initPayment = async (payload: ISSLCommerzInitPayload): Promise<string> => {
  if (!config.SSL.STORE_ID || !config.SSL.STORE_PASS) {
    throw new AppError(
      StatusCodes.INTERNAL_SERVER_ERROR,
      "SSLCommerz sandbox credentials are not configured on the server"
    );
  }

  const body = new URLSearchParams({
    store_id: config.SSL.STORE_ID,
    store_passwd: config.SSL.STORE_PASS,
    total_amount: String(payload.amount),
    currency: "BDT",
    tran_id: payload.transactionId,
    success_url: `${config.SSL.SSL_SUCCESS_BACKEND_URL}?transactionId=${encodeURIComponent(payload.transactionId)}`,
    fail_url: `${config.SSL.SSL_FAIL_BACKEND_URL}?transactionId=${encodeURIComponent(payload.transactionId)}`,
    cancel_url: `${config.SSL.SSL_CANCEL_BACKEND_URL}?transactionId=${encodeURIComponent(payload.transactionId)}`,
    ipn_url: config.SSL.SSL_IPN_URL,
    shipping_method: "NO",
    product_name: payload.productName,
    product_category: "Vehicle Rental",
    product_profile: "general",
    cus_name: payload.customerName,
    cus_email: payload.customerEmail,
    cus_add1: payload.customerAddress || "N/A",
    cus_city: payload.customerCity || "Dhaka",
    cus_postcode: "1200",
    cus_country: "Bangladesh",
    cus_phone: payload.customerPhone || "01700000000",
  });

  const response = await axios.post(config.SSL.SSL_PAYMENT_API, body.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    timeout: 15000,
  });

  const gatewayPageURL = response.data?.GatewayPageURL;
  if (!gatewayPageURL) {
    throw new AppError(
      StatusCodes.BAD_GATEWAY,
      response.data?.failedreason || "Failed to initialize SSLCommerz payment session"
    );
  }

  return gatewayPageURL as string;
};

const validatePayment = async (
  valId: string
): Promise<ISSLCommerzValidationResult> => {
  if (!valId) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Missing SSLCommerz validation ID");
  }

  const url = `${config.SSL.SSL_VALIDATION_API}?val_id=${encodeURIComponent(
    valId
  )}&store_id=${encodeURIComponent(config.SSL.STORE_ID)}&store_passwd=${encodeURIComponent(
    config.SSL.STORE_PASS
  )}&v=1&format=json`;

  const response = await axios.get(url, { timeout: 15000 });
  return response.data as ISSLCommerzValidationResult;
};

export const SSLService = {
  initPayment,
  validatePayment,
};
