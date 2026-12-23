import { v2 as cloudinary } from "cloudinary";
import config from ".";

cloudinary.config({
  cloud_name: config.cloudinary.cloud_name,
  api_key: config.cloudinary.api_key,
  api_secret: config.cloudinary.api_secret,
});

export const deleteImageFromCloudinary = async (url?: string | null) => {
  if (!url || !url.includes("res.cloudinary.com")) return;

  try {
    // Handles URLs with optional transformations and folders: /upload/v123/drivegrid/file.jpg
    const cleanUrl = url.split("?")[0];
    const match = cleanUrl.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+$/);
    if (match?.[1]) {
      await cloudinary.uploader.destroy(match[1]);
    }
  } catch (error) {
    console.error("Cloudinary deletion failed:", error);
  }
};

export const cloudinaryUpload = cloudinary;
