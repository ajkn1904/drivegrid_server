import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(72, "Password is too long"),
  phone: z.string().trim().min(7).max(20).optional(),
  // Restrict self-registration to non-privileged roles only
  role: z.enum(["CUSTOMER", "OWNER"]).default("CUSTOMER"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const googleLoginSchema = z.object({
  idToken: z.string().min(10, "Valid Google ID token is required"),
});

export type TRegisterPayload = z.infer<typeof registerSchema>;
export type TLoginPayload = z.infer<typeof loginSchema>;
export type TGoogleLoginPayload = z.infer<typeof googleLoginSchema>;
