import { Role } from "@prisma/client";
import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  avatarUrl: z.string().url("Invalid image URL").optional(),
  removeAvatar: z.boolean().optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.nativeEnum(Role),
});

export const updateUserStatusSchema = z.object({
  isBlocked: z.boolean(),
});

export type TUpdateProfilePayload = z.infer<typeof updateProfileSchema>;
