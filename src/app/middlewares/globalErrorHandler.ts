import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { ZodError } from "zod";
import config from "../../config";
import { deleteImageFromCloudinary } from "../../config/cloudinary.config";
import AppError from "../errors/AppError";
import { handleZodError } from "../helpers/handleZodError";
import { TErrorSource } from "../interfaces/error.interface";

const globalErrorHandler = async (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  // Clean up uploaded Cloudinary assets if the request failed after upload
  if (req.file?.path) {
    await deleteImageFromCloudinary(req.file.path);
  }
  if (Array.isArray(req.files) && req.files.length > 0) {
    await Promise.all(req.files.map((file) => deleteImageFromCloudinary(file.path)));
  }

  let statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
  let message = "Something went wrong";
  let errorSources: TErrorSource[] = [];

  const errorObj = err as {
    name?: string;
    code?: string;
    message?: string;
    stack?: string;
    meta?: Record<string, unknown>;
  };

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof ZodError) {
    const simplified = handleZodError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
    errorSources = simplified.errorSources;
  } else if (errorObj?.name === "JsonWebTokenError") {
    statusCode = StatusCodes.UNAUTHORIZED;
    message = "Invalid token";
  } else if (errorObj?.name === "TokenExpiredError") {
    statusCode = StatusCodes.UNAUTHORIZED;
    message = "Token has expired";
  } else if (errorObj?.code === "P2002") {
    statusCode = StatusCodes.CONFLICT;
    const target = Array.isArray(errorObj.meta?.target)
      ? errorObj.meta.target.join(", ")
      : "field";
    message = `Duplicate value for unique ${target}`;
  } else if (errorObj?.code === "P2025") {
    statusCode = StatusCodes.NOT_FOUND;
    message = "Requested record was not found";
  } else if (errorObj?.code === "P2003") {
    statusCode = StatusCodes.BAD_REQUEST;
    message = "Invalid reference to a related record";
  } else if (errorObj?.name === "PrismaClientValidationError") {
    statusCode = StatusCodes.BAD_REQUEST;
    message = "Invalid database query input";
  } else if (err instanceof Error && !config.is_prod) {
    message = err.message;
  }

  if (!config.is_prod) {
    console.error("[API ERROR]", err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errorSources.length > 0 ? { errorSources } : {}),
    ...(!config.is_prod && errorObj?.stack ? { stack: errorObj.stack } : {}),
  });
};

export default globalErrorHandler;
