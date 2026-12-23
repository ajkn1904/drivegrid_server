import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import { StatusCodes } from "http-status-codes";
import AppError from "../app/errors/AppError";
import { cloudinaryUpload } from "./cloudinary.config";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const storage = new CloudinaryStorage({
  cloudinary: cloudinaryUpload,
  params: {
    public_id: (_req, file) => {
      const baseName = file.originalname
        .toLowerCase()
        .replace(/\.[^/.]+$/, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      return `drivegrid/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${baseName}`;
    },
  },
});

export const multerUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          StatusCodes.BAD_REQUEST,
          "Only JPG, PNG, WebP, or GIF images are allowed"
        )
      );
      return;
    }
    cb(null, true);
  },
});
