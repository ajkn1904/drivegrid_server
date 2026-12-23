import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import AppError from "../errors/AppError";

/**
 * Allows multipart/form-data requests carrying a JSON payload in `req.body.data`
 * alongside uploaded files to pass straight into existing Zod validation.
 */
export const parseMultipartJson = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  if (typeof req.body?.data === "string") {
    try {
      req.body = JSON.parse(req.body.data);
    } catch {
      return next(new AppError(StatusCodes.BAD_REQUEST, "Invalid JSON payload in data field"));
    }
  }
  next();
};
