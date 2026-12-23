import { BookingStatus, Prisma } from "@prisma/client";

export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.PAID,
  BookingStatus.APPROVED,
];

export const vehicleFilterableFields = [
  "searchTerm",
  "type",
  "city",
  "transmission",
  "fuelType",
  "minPrice",
  "maxPrice",
  "minSeats",
  "isAvailable",
  "startDate",
  "endDate",
] as const;

export const vehicleSearchableFields = [
  "title",
  "brand",
  "model",
  "city",
  "plateNumber",
] as const;

export const vehicleSortableFields = [
  "createdAt",
  "pricePerDay",
  "year",
  "avgRating",
  "seats",
] as const;

export const vehiclePublicSelect = {
  id: true,
  ownerId: true,
  title: true,
  brand: true,
  model: true,
  year: true,
  type: true,
  transmission: true,
  fuelType: true,
  seats: true,
  city: true,
  address: true,
  pricePerDay: true,
  plateNumber: true,
  description: true,
  images: true,
  isAvailable: true,
  avgRating: true,
  reviewCount: true,
  createdAt: true,
  updatedAt: true,
  owner: {
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      phone: true,
    },
  },
} satisfies Prisma.VehicleSelect;
