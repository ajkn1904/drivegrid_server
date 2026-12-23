import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import pick from "../../helpers/pick";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { userFilterableFields } from "./user.constant";
import { UserService } from "./user.service";

const getAllUsers = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query as Record<string, string>, userFilterableFields);
  const options = pick(req.query as Record<string, string>, [
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]);
  const result = await UserService.getAllUsers(filters, options);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Users fetched successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getUserById = catchAsync(async (req: Request, res: Response) => {
  const result = await UserService.getUserById(String(req.params.id));

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "User fetched successfully",
    data: result,
  });
});

const updateMyProfile = catchAsync(async (req: Request, res: Response) => {
  const payload = {
    ...req.body,
    ...(req.file?.path ? { avatarUrl: req.file.path } : {}),
  };
  const result = await UserService.updateMyProfile(req.user!.userId, payload);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Profile updated successfully",
    data: result,
  });
});

const changeUserRole = catchAsync(async (req: Request, res: Response) => {
  const result = await UserService.changeUserRole(
    String(req.params.id),
    req.body.role,
    req.user!.userId
  );

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "User role updated successfully",
    data: result,
  });
});

const toggleBlockUser = catchAsync(async (req: Request, res: Response) => {
  const result = await UserService.toggleBlockUser(
    String(req.params.id),
    req.body.isBlocked,
    req.user!.userId
  );

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: req.body.isBlocked ? "User blocked successfully" : "User unblocked successfully",
    data: result,
  });
});

export const UserController = {
  getAllUsers,
  getUserById,
  updateMyProfile,
  changeUserRole,
  toggleBlockUser,
};
