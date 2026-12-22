import { v2 as cloudinary } from "cloudinary";
import config from ".";

cloudinary.config({
  cloud_name: config.cloudinary.cloud_name,
  api_key: config.cloudinary.api_key,
  api_secret: config.cloudinary.api_secret,
});

export const deleteImageFromCloudinary = async (url: string) => {
  try {
    const regex = /\/v\d+\/(.*?)\.(jpg|jpeg|png|gif|webp)$/i;
    const match = url.match(regex);
    if (match?.[1]) {
      await cloudinary.uploader.destroy(match[1]);
    }
  } catch (error) {
    console.error("Cloudinary deletion failed:", error);
  }
};

export const cloudinaryUpload = cloudinary;
