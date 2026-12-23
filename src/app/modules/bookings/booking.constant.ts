import { BookingStatus, Prisma } from "@prisma/client";

export const bookingFilterableFields = ["searchTerm", "status", "paymentStatus"] as const;
export const bookingSortableFields = [
  "createdAt",
  "startDate",
  "endDate",
  "totalAmount",
  "status",
] as const;

export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.PAID,
  BookingStatus.APPROVED,
];

export const bookingListSelect = {
  id: true,
  vehicleId: true,
  customerId: true,
  ownerId: true,
  startDate: true,
  endDate: true,
  totalDays: true,
  totalAmount: true,
  status: true,
  paymentStatus: true,
  pickupNote: true,
  cancelReason: true,
  createdAt: true,
  updatedAt: true,
  vehicle: {
    select: {
      id: true,
      title: true,
      type: true,
      city: true,
      address: true,
      plateNumber: true,
      pricePerDay: true,
      images: true,
    },
  },
  customer: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
    },
  },
  owner: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
    },
  },
  payment: {
    select: {
      id: true,
      transactionId: true,
      amount: true,
      currency: true,
      status: true,
      gatewayName: true,
      paidAt: true,
    },
  },
  review: {
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
    },
  },
} satisfies Prisma.BookingSelect;
