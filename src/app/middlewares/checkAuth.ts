import { NextFunction, Request, Response } from "express";
import { Role } from "@prisma/client";
import { StatusCodes } from "http-status-codes";
import AppError from "../errors/AppError";
import { verifyToken } from "../utils/jwt";
import { prisma } from "../utils/prisma";
import config from "../../config";

export const checkAuth =
  (...allowedRoles: Role[]) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;
      let accessToken = authHeader?.startsWith("Bearer ")
        ? authHeader.slice(7)
        : req.cookies?.accessToken;

      if (!accessToken) {
        throw new AppError(StatusCodes.UNAUTHORIZED, "Authentication token is required");
      }

      const decoded = verifyToken(accessToken, config.jwt.jwt_secret);
      if (!decoded?.email || !decoded?.userId) {
        throw new AppError(StatusCodes.UNAUTHORIZED, "Invalid authentication token");
      }

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true, role: true, isBlocked: true },
      });

      if (!user) {
        throw new AppError(StatusCodes.UNAUTHORIZED, "User account no longer exists");
      }

      if (user.isBlocked) {
        throw new AppError(StatusCodes.FORBIDDEN, "Your account has been blocked by admin");
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        throw new AppError(
          StatusCodes.FORBIDDEN,
          "You do not have permission to access this resource"
        );
      }

      req.user = {
        userId: user.id,
        email: user.email,
        role: user.role,
      };

      next();
    } catch (error) {
      next(error);
    }
  };

export const verifyAdmin = checkAuth(Role.ADMIN);
export const verifyOwner = checkAuth(Role.OWNER, Role.ADMIN);
export const verifyCustomer = checkAuth(Role.CUSTOMER, Role.ADMIN);
