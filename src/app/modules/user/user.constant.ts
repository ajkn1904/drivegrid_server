import { Prisma } from "@prisma/client";

export const userFilterableFields = ["searchTerm", "role", "isBlocked"] as const;
export const userSearchableFields = ["name", "email", "phone"] as const;
export const userSortableFields = ["createdAt", "name", "email", "role"] as const;

export const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  authProvider: true,
  googleId: true,
  phone: true,
  avatarUrl: true,
  isBlocked: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;
