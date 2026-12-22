import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const isProd = process.env.NODE_ENV === "production";

export default {
  node_env: process.env.NODE_ENV || "development",
  is_prod: isProd,
  port: Number(process.env.PORT) || 5000,
  database_url: process.env.DATABASE_URL || "",
  frontend_url: process.env.FRONTEND_URL || "http://localhost:3000",
  salt_round: Number(process.env.SALT_ROUND) || 12,
  google_client_id: process.env.GOOGLE_CLIENT_ID || "",
  cloudinary: {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || "",
    api_key: process.env.CLOUDINARY_API_KEY || "",
    api_secret: process.env.CLOUDINARY_API_SECRET || "",
  },
  jwt: {
    jwt_secret: process.env.JWT_SECRET || "",
    expires_in: process.env.EXPIRES_IN || "1d",
    refresh_token_secret: process.env.REFRESH_TOKEN_SECRET || "",
    refresh_token_expires_in: process.env.REFRESH_TOKEN_EXPIRES_IN || "30d",
  },
  SSL: {
    STORE_ID: process.env.STORE_ID || "",
    STORE_PASS: process.env.STORE_PASS || "",
    SSL_PAYMENT_API:
      process.env.SSL_PAYMENT_API ||
      "https://sandbox.sslcommerz.com/gwprocess/v3/api.php",
    SSL_VALIDATION_API:
      process.env.SSL_VALIDATION_API ||
      "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php",
    SSL_SUCCESS_FRONTEND_URL: process.env.SSL_SUCCESS_FRONTEND_URL || "",
    SSL_FAIL_FRONTEND_URL: process.env.SSL_FAIL_FRONTEND_URL || "",
    SSL_CANCEL_FRONTEND_URL: process.env.SSL_CANCEL_FRONTEND_URL || "",
    SSL_SUCCESS_BACKEND_URL: process.env.SSL_SUCCESS_BACKEND_URL || "",
    SSL_FAIL_BACKEND_URL: process.env.SSL_FAIL_BACKEND_URL || "",
    SSL_CANCEL_BACKEND_URL: process.env.SSL_CANCEL_BACKEND_URL || "",
    SSL_IPN_URL: process.env.SSL_IPN_URL || "",
  },
};
