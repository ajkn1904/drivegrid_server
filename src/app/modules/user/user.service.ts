import { Prisma, Role } from "@prisma/client";
import { StatusCodes } from "http-status-codes";
import AppError from "../../errors/AppError";
import { IPaginationOptions, paginationHelper } from "../../helpers/paginationHelper";
import { prisma } from "../../utils/prisma";
import {
  safeUserSelect,
  userSearchableFields,
  userSortableFields,
} from "./user.constant";
import { TUpdateProfilePayload } from "./user.validation";

interface UserFilters {
  searchTerm?: string;
  role?: string;
  isBlocked?: string;
}

const getAllUsers = async (filters: UserFilters, options: IPaginationOptions) => {
  const { page, limit, skip, sortBy, sortOrder } = paginationHelper.calculatePagination(
    options,
    userSortableFields
  );

  const andConditions: Prisma.UserWhereInput[] = [];

  if (filters.searchTerm) {
    andConditions.push({
      OR: userSearchableFields.map((field) => ({
        [field]: { contains: filters.searchTerm, mode: "insensitive" },
      })),
    });
  }

  if (filters.role && Object.values(Role).includes(filters.role as Role)) {
    andConditions.push({ role: filters.role as Role });
  }

  if (filters.isBlocked === "true" || filters.isBlocked === "false") {
    andConditions.push({ isBlocked: filters.isBlocked === "true" });
  }

  const where: Prisma.UserWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const [data, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: {
        ...safeUserSelect,
        _count: { select: { vehicles: true, customerBookings: true } },
      },
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    data,
  };
};

const getUserById = async (id: string) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      ...safeUserSelect,
      _count: { select: { vehicles: true, customerBookings: true, ownerBookings: true } },
    },
  });

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  return user;
};

const updateMyProfile = async (userId: string, payload: TUpdateProfilePayload) => {
  return prisma.user.update({
    where: { id: userId },
    data: payload,
    select: safeUserSelect,
  });
};

const changeUserRole = async (targetUserId: string, role: Role, actingAdminId: string) => {
  if (targetUserId === actingAdminId) {
    throw new AppError(StatusCodes.BAD_REQUEST, "You cannot change your own role");
  }

  const existing = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  return prisma.user.update({
    where: { id: targetUserId },
    data: { role },
    select: safeUserSelect,
  });
};

const toggleBlockUser = async (
  targetUserId: string,
  isBlocked: boolean,
  actingAdminId: string
) => {
  if (targetUserId === actingAdminId) {
    throw new AppError(StatusCodes.BAD_REQUEST, "You cannot block your own account");
  }

  const existing = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  return prisma.user.update({
    where: { id: targetUserId },
    data: { isBlocked },
    select: safeUserSelect,
  });
};

export const UserService = {
  getAllUsers,
  getUserById,
  updateMyProfile,
  changeUserRole,
  toggleBlockUser,
};
