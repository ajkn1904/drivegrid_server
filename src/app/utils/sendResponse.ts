import { Response } from "express";

export interface IPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const sendResponse = <T>(
  res: Response,
  jsonData: {
    statusCode: number;
    success: boolean;
    message: string;
    meta?: IPaginationMeta;
    data?: T | null;
  }
) => {
  res.status(jsonData.statusCode).json({
    success: jsonData.success,
    message: jsonData.message,
    ...(jsonData.meta ? { meta: jsonData.meta } : {}),
    data: jsonData.data ?? null,
  });
};

export default sendResponse;
