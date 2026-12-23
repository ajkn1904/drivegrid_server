import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import pick from "../../helpers/pick";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { vehicleFilterableFields } from "./vehicle.constant";
import { VehicleService } from "./vehicle.service";

const getUploadedPaths = (req: Request): string[] => {
  if (!Array.isArray(req.files)) return [];
  return req.files.map((file) => file.path).filter(Boolean);
};

const createVehicle = catchAsync(async (req: Request, res: Response) => {
  const uploadedImages = getUploadedPaths(req);
  const existingBodyImages = Array.isArray(req.body.images) ? req.body.images : [];
  const payload = {
    ...req.body,
    images: [...existingBodyImages, ...uploadedImages].slice(0, 6),
  };

  const result = await VehicleService.createVehicle(req.user!.userId, payload);

  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Vehicle created successfully",
    data: result,
  });
});

const getAllVehicles = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query as Record<string, string>, vehicleFilterableFields);
  const options = pick(req.query as Record<string, string>, [
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]);
  const result = await VehicleService.getAllVehicles(filters, options);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Vehicles fetched successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getMyVehicles = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query as Record<string, string>, vehicleFilterableFields);
  const options = pick(req.query as Record<string, string>, [
    "page",
    "limit",
    "sortBy",
    "sortOrder",
  ]);
  const result = await VehicleService.getAllVehicles(filters, options, req.user!.userId);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Owner vehicles fetched successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getVehicleById = catchAsync(async (req: Request, res: Response) => {
  const result = await VehicleService.getVehicleById(String(req.params.id));

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Vehicle fetched successfully",
    data: result,
  });
});

const updateVehicle = catchAsync(async (req: Request, res: Response) => {
  const uploadedImages = getUploadedPaths(req);
  const hasExplicitImages = Array.isArray(req.body.images);
  const payload =
    uploadedImages.length > 0 || hasExplicitImages
      ? {
          ...req.body,
          images: [...(hasExplicitImages ? req.body.images : []), ...uploadedImages].slice(
            0,
            6
          ),
        }
      : req.body;

  const result = await VehicleService.updateVehicle(
    String(req.params.id),
    req.user!,
    payload
  );

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Vehicle updated successfully",
    data: result,
  });
});

const deleteVehicle = catchAsync(async (req: Request, res: Response) => {
  const result = await VehicleService.deleteVehicle(String(req.params.id), req.user!);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Vehicle deleted successfully",
    data: result,
  });
});

const getFilterCities = catchAsync(async (_req: Request, res: Response) => {
  const result = await VehicleService.getFilterCities();

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Cities fetched successfully",
    data: result,
  });
});

export const VehicleController = {
  createVehicle,
  getAllVehicles,
  getMyVehicles,
  getVehicleById,
  updateVehicle,
  deleteVehicle,
  getFilterCities,
};
