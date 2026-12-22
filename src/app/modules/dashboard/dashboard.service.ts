import { BookingStatus, PaymentStatus, Role } from "@prisma/client";
import { prisma } from "../../utils/prisma";

const getGroupCount = (
  row?: { _count?: true | { _all?: number } }
): number => {
  if (!row || !row._count || row._count === true) return 0;
  return row._count._all ?? 0;
};

const getAdminStats = async () => {
  const [
    totalUsers,
    blockedUsers,
    totalVehicles,
    availableVehicles,
    totalBookings,
    bookingsByStatus,
    revenueAgg,
    recentBookings,
  ] = await prisma.$transaction([
    prisma.user.count(),
    prisma.user.count({ where: { isBlocked: true } }),
    prisma.vehicle.count(),
    prisma.vehicle.count({ where: { isAvailable: true } }),
    prisma.booking.count(),
    prisma.booking.groupBy({
      by: ["status"],
      orderBy: { status: "asc" },
      _count: { _all: true },
    }),
    prisma.payment.aggregate({
      where: { status: PaymentStatus.PAID },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.booking.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        paymentStatus: true,
        totalAmount: true,
        createdAt: true,
        vehicle: { select: { title: true, plateNumber: true } },
        customer: { select: { name: true, email: true } },
      },
    }),
  ]);

  const statusCounts = Object.values(BookingStatus).map((status) => ({
    status,
    count: getGroupCount(bookingsByStatus.find((row) => row.status === status)),
  }));

  return {
    role: Role.ADMIN,
    metrics: {
      totalUsers,
      blockedUsers,
      totalVehicles,
      availableVehicles,
      totalBookings,
      paidPayments: revenueAgg._count._all,
      totalRevenue: Number(revenueAgg._sum.amount || 0),
    },
    bookingsByStatus: statusCounts,
    recentBookings,
  };
};

const getOwnerStats = async (ownerId: string) => {
  const [
    totalVehicles,
    availableVehicles,
    totalBookings,
    bookingsByStatus,
    revenueAgg,
    recentBookings,
  ] = await prisma.$transaction([
    prisma.vehicle.count({ where: { ownerId } }),
    prisma.vehicle.count({ where: { ownerId, isAvailable: true } }),
    prisma.booking.count({ where: { ownerId } }),
    prisma.booking.groupBy({
      by: ["status"],
      where: { ownerId },
      orderBy: { status: "asc" },
      _count: { _all: true },
    }),
    prisma.booking.aggregate({
      where: {
        ownerId,
        paymentStatus: PaymentStatus.PAID,
        status: { not: BookingStatus.CANCELLED },
      },
      _sum: { totalAmount: true },
    }),
    prisma.booking.findMany({
      where: { ownerId },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        paymentStatus: true,
        totalAmount: true,
        createdAt: true,
        vehicle: { select: { title: true, plateNumber: true } },
        customer: { select: { name: true, email: true } },
      },
    }),
  ]);

  const statusCounts = Object.values(BookingStatus).map((status) => ({
    status,
    count: getGroupCount(bookingsByStatus.find((row) => row.status === status)),
  }));

  return {
    role: Role.OWNER,
    metrics: {
      totalVehicles,
      availableVehicles,
      totalBookings,
      pendingApprovals:
        statusCounts.find((s) => s.status === BookingStatus.PAID)?.count ?? 0,
      totalEarnings: Number(revenueAgg._sum.totalAmount || 0),
    },
    bookingsByStatus: statusCounts,
    recentBookings,
  };
};

const getCustomerStats = async (customerId: string) => {
  const [totalBookings, bookingsByStatus, spentAgg, totalReviews, recentBookings] =
    await prisma.$transaction([
      prisma.booking.count({ where: { customerId } }),
      prisma.booking.groupBy({
        by: ["status"],
        where: { customerId },
        orderBy: { status: "asc" },
        _count: { _all: true },
      }),
      prisma.payment.aggregate({
        where: { customerId, status: PaymentStatus.PAID },
        _sum: { amount: true },
      }),
      prisma.review.count({ where: { customerId } }),
      prisma.booking.findMany({
        where: { customerId },
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          status: true,
          paymentStatus: true,
          totalAmount: true,
          createdAt: true,
          vehicle: { select: { title: true, plateNumber: true } },
        },
      }),
    ]);

  const statusCounts = Object.values(BookingStatus).map((status) => ({
    status,
    count: getGroupCount(bookingsByStatus.find((row) => row.status === status)),
  }));

  return {
    role: Role.CUSTOMER,
    metrics: {
      totalBookings,
      activeTrips:
        (statusCounts.find((s) => s.status === BookingStatus.PAID)?.count ?? 0) +
        (statusCounts.find((s) => s.status === BookingStatus.APPROVED)?.count ?? 0),
      completedTrips:
        statusCounts.find((s) => s.status === BookingStatus.COMPLETED)?.count ?? 0,
      totalSpent: Number(spentAgg._sum.amount || 0),
      totalReviews,
    },
    bookingsByStatus: statusCounts,
    recentBookings,
  };
};

const getStatsByRole = async (userId: string, role: Role) => {
  if (role === Role.ADMIN) return getAdminStats();
  if (role === Role.OWNER) return getOwnerStats(userId);
  return getCustomerStats(userId);
};

export const DashboardService = {
  getStatsByRole,
};
