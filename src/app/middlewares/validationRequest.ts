import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";

export const validationRequest =
  (zodSchema: ZodType) => async (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.body = await zodSchema.parseAsync(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
