import {
  FuelType,
  Prisma,
  Role,
  Transmission,
  VehicleType,
} from "@prisma/client";
import { StatusCodes } from "http-status-codes";
import { deleteImageFromCloudinary } from "../../../config/cloudinary.config";
import AppError from "../../errors/AppError";
import { IPaginationOptions, paginationHelper } from "../../helpers/paginationHelper";
import { AuthUser } from "../../interfaces";
import { prisma } from "../../utils/prisma";
import {
  ACTIVE_BOOKING_STATUSES,
  vehiclePublicSelect,
  vehicleSearchableFields,
  vehicleSortableFields,
} from "./vehicle.constant";
import { TCreateVehiclePayload, TUpdateVehiclePayload } from "./vehicle.validation";

export interface VehicleFilters {
  searchTerm?: string;
  type?: string;
  city?: string;
  transmission?: string;
  fuelType?: string;
  minPrice?: string;
  maxPrice?: string;
  minSeats?: string;
  isAvailable?: string;
  startDate?: string;
  endDate?: string;
}

const getTodayUtc = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

const withBookingState = <T extends { _count?: { bookings: number } }>(vehicle: T) => {
  const activeBookingCount = vehicle._count?.bookings ?? 0;
  const { _count: _unused, ...rest } = vehicle;
  return {
    ...rest,
    activeBookingCount,
    isBooked: activeBookingCount > 0,
  };
};

const getActiveCountSelect = () => ({
  _count: {
    select: {
      bookings: {
        where: {
          status: { in: ACTIVE_BOOKING_STATUSES },
          endDate: { gte: getTodayUtc() },
        },
      },
    },
  },
});

const buildWhereClause = (
  filters: VehicleFilters,
  ownerId?: string
): Prisma.VehicleWhereInput => {
  const andConditions: Prisma.VehicleWhereInput[] = [];

  if (ownerId) {
    andConditions.push({ ownerId });
  }

  if (filters.searchTerm?.trim()) {
    const term = filters.searchTerm.trim();
    andConditions.push({
      OR: vehicleSearchableFields.map((field) => ({
        [field]: { contains: term, mode: "insensitive" },
      })),
    });
  }

  if (filters.type && Object.values(VehicleType).includes(filters.type as VehicleType)) {
    andConditions.push({ type: filters.type as VehicleType });
  }

  if (filters.city?.trim()) {
    andConditions.push({
      city: { equals: filters.city.trim(), mode: "insensitive" },
    });
  }

  if (
    filters.transmission &&
    Object.values(Transmission).includes(filters.transmission as Transmission)
  ) {
    andConditions.push({ transmission: filters.transmission as Transmission });
  }

  if (
    filters.fuelType &&
    Object.values(FuelType).includes(filters.fuelType as FuelType)
  ) {
    andConditions.push({ fuelType: filters.fuelType as FuelType });
  }

  const minPrice = Number(filters.minPrice);
  const maxPrice = Number(filters.maxPrice);
  if (Number.isFinite(minPrice) && minPrice >= 0) {
    andConditions.push({ pricePerDay: { gte: minPrice } });
  }
  if (Number.isFinite(maxPrice) && maxPrice > 0) {
    andConditions.push({ pricePerDay: { lte: maxPrice } });
  }

  const minSeats = Number(filters.minSeats);
  if (Number.isFinite(minSeats) && minSeats >= 1) {
    andConditions.push({ seats: { gte: Math.floor(minSeats) } });
  }

  if (filters.isAvailable === "true" || filters.isAvailable === "false") {
    andConditions.push({ isAvailable: filters.isAvailable === "true" });
  }

  // Exclude vehicles that already have an overlapping active booking
  if (filters.startDate && filters.endDate) {
    const start = new Date(filters.startDate);
    const end = new Date(filters.endDate);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start <= end) {
      andConditions.push({
        NOT: {
          bookings: {
            some: {
              status: { in: ACTIVE_BOOKING_STATUSES },
              startDate: { lte: end },
              endDate: { gte: start },
            },
          },
        },
      });
    }
  }

  return andConditions.length > 0 ? { AND: andConditions } : {};
};

const createVehicle = async (ownerId: string, payload: TCreateVehiclePayload) => {
  return prisma.vehicle.create({
    data: {
      ...payload,
      ownerId,
    },
    select: vehiclePublicSelect,
  });
};

const getAllVehicles = async (
  filters: VehicleFilters,
  options: IPaginationOptions,
  ownerId?: string
) => {
  const { page, limit, skip, sortBy, sortOrder } = paginationHelper.calculatePagination(
    options,
    vehicleSortableFields
  );

  const where = buildWhereClause(filters, ownerId);

  const [rows, total] = await prisma.$transaction([
    prisma.vehicle.findMany({
      where,
      select: {
        ...vehiclePublicSelect,
        ...getActiveCountSelect(),
      },
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
    prisma.vehicle.count({ where }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    data: rows.map(withBookingState),
  };
};

const getVehicleById = async (id: string) => {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id },
    select: {
      ...vehiclePublicSelect,
      ...getActiveCountSelect(),
      bookings: {
        where: {
          status: { in: ACTIVE_BOOKING_STATUSES },
          endDate: { gte: getTodayUtc() },
        },
        select: {
          startDate: true,
          endDate: true,
          status: true,
        },
        orderBy: { startDate: "asc" },
        take: 20,
      },
      reviews: {
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          customer: { select: { id: true, name: true, avatarUrl: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });

  if (!vehicle) {
    throw new AppError(StatusCodes.NOT_FOUND, "Vehicle not found");
  }

  return withBookingState(vehicle);
};

const updateVehicle = async (
  id: string,
  user: AuthUser,
  payload: TUpdateVehiclePayload
) => {
  const existing = await prisma.vehicle.findUnique({
    where: { id },
    select: { id: true, ownerId: true, images: true },
  });

  if (!existing) {
    throw new AppError(StatusCodes.NOT_FOUND, "Vehicle not found");
  }

  if (user.role !== Role.ADMIN && existing.ownerId !== user.userId) {
    throw new AppError(StatusCodes.FORBIDDEN, "You can only edit your own vehicles");
  }

  const updated = await prisma.vehicle.update({
    where: { id },
    data: payload,
    select: vehiclePublicSelect,
  });

  // Delete any removed/replaced Cloudinary images after DB update succeeds
  if (Array.isArray(payload.images)) {
    const nextSet = new Set(payload.images);
    const removedImages = existing.images.filter((url) => !nextSet.has(url));
    if (removedImages.length > 0) {
      await Promise.all(removedImages.map((url) => deleteImageFromCloudinary(url)));
    }
  }

  return updated;
};

const deleteVehicle = async (id: string, user: AuthUser) => {
  const existing = await prisma.vehicle.findUnique({
    where: { id },
    select: { id: true, ownerId: true, images: true },
  });

  if (!existing) {
    throw new AppError(StatusCodes.NOT_FOUND, "Vehicle not found");
  }

  if (user.role !== Role.ADMIN && existing.ownerId !== user.userId) {
    throw new AppError(StatusCodes.FORBIDDEN, "You can only delete your own vehicles");
  }

  const activeBookings = await prisma.booking.count({
    where: {
      vehicleId: id,
      status: { in: ACTIVE_BOOKING_STATUSES },
    },
  });

  if (activeBookings > 0) {
    throw new AppError(
      StatusCodes.CONFLICT,
      "Cannot delete a vehicle with active bookings. Mark it unavailable instead."
    );
  }

  await prisma.vehicle.delete({ where: { id } });

  if (existing.images.length > 0) {
    await Promise.all(existing.images.map((url) => deleteImageFromCloudinary(url)));
  }

  return { id };
};

const getFilterCities = async () => {
  const rows = await prisma.vehicle.findMany({
    distinct: ["city"],
    select: { city: true },
    orderBy: { city: "asc" },
  });

  return rows.map((row) => row.city);
};

export const VehicleService = {
  createVehicle,
  getAllVehicles,
  getVehicleById,
  updateVehicle,
  deleteVehicle,
  getFilterCities,
};
