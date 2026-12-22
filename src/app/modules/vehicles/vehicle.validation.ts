import { FuelType, Transmission, VehicleType } from "@prisma/client";
import { z } from "zod";

const currentYear = new Date().getFullYear();

export const createVehicleSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(100),
  brand: z.string().trim().min(2, "Brand is required").max(50),
  model: z.string().trim().min(1, "Model is required").max(50),
  year: z.coerce
    .number()
    .int()
    .min(1990, "Year must be 1990 or later")
    .max(currentYear + 1, "Invalid model year"),
  type: z.nativeEnum(VehicleType),
  transmission: z.nativeEnum(Transmission),
  fuelType: z.nativeEnum(FuelType),
  seats: z.coerce.number().int().min(1).max(20),
  city: z.string().trim().min(2, "City is required").max(60),
  address: z.string().trim().min(4, "Pickup address is required").max(200),
  pricePerDay: z.coerce
    .number()
    .positive("Price per day must be greater than 0")
    .max(1000000, "Price is too high"),
  plateNumber: z
    .string()
    .trim()
    .min(3, "Plate number is required")
    .max(30)
    .transform((v) => v.toUpperCase()),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(2000),
  images: z
    .array(z.string().trim().url("Each image must be a valid URL"))
    .max(6, "Maximum 6 images allowed")
    .optional()
    .default([]),
  isAvailable: z.boolean().optional().default(true),
});

export const updateVehicleSchema = createVehicleSchema.partial();

export type TCreateVehiclePayload = z.infer<typeof createVehicleSchema>;
export type TUpdateVehiclePayload = z.infer<typeof updateVehicleSchema>;
