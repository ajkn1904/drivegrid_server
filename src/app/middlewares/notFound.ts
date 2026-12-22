import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

const notFound = (req: Request, res: Response, _next: NextFunction) => {
  res.status(StatusCodes.NOT_FOUND).json({
    success: false,
    message: "API route not found",
    error: {
      path: req.originalUrl,
      message: `Cannot ${req.method} ${req.originalUrl}`,
    },
  });
};

export default notFound;
