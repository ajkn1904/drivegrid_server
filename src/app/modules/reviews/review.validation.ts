import { z } from "zod";

export const createReviewSchema = z.object({
  bookingId: z.string().uuid("Invalid booking ID"),
  rating: z.coerce.number().int().min(1, "Minimum rating is 1").max(5, "Maximum rating is 5"),
  comment: z.string().trim().min(5, "Please write at least 5 characters").max(600),
});

export type TCreateReviewPayload = z.infer<typeof createReviewSchema>;
