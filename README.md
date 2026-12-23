# DriveGrid Server

REST API for **DriveGrid** — a full-stack Car & Bike Rental platform built with Express 5, TypeScript, Prisma ORM (multi-file schema), PostgreSQL, JWT, Google OAuth verification, Zod 4, Cloudinary/Multer, and SSLCommerz Sandbox.

## Problem Statement

Manual car and bike rentals suffer from double bookings, unverified payments, and unclear approval states. DriveGrid solves this with atomic date-overlap validation, server-verified online payments, automatic refunds on cancellation, and strict role-based dashboards.

## Roles & Permissions

- **CUSTOMER:** Browse vehicles, book dates, pay via SSLCommerz, cancel own pending/paid bookings (automatic refund status), view history & download PDF invoices, submit reviews on completed trips, update profile with photo upload.
- **OWNER:** Full CRUD on own vehicles (multi-image Cloudinary upload with old-image deletion), view/approve/complete/cancel bookings on own fleet, receive unresolved rental request count badge, track earnings.
- **ADMIN:** User moderation (list, change role, block/unblock), manage all vehicles and bookings, inspect all verified payments, view platform revenue stats.

## API Modules

| Prefix | Module | Highlights |
| --- | --- | --- |
| `/api/auth` | Auth | Email/password register & login, Google ID token verification, refresh, logout, `/me` |
| `/api/users` | User | Profile update with single Cloudinary avatar upload & old-image deletion, Admin user search/filter/sort/paginate, role change, block/unblock |
| `/api/vehicles` | Vehicles | Public search/filter/sort/pagination + date-availability filter, Owner/Admin CRUD with multi-image upload, ownership check & Cloudinary cleanup |
| `/api/bookings` | Bookings | Serializable no-double-booking transaction, server-computed pricing, role-based status workflow, atomic `REFUNDED` status on paid cancellation |
| `/api/payments` | Payments | SSLCommerz v4 sandbox init, server-to-server validation, idempotent IPN, Admin payment ledger |
| `/api/reviews` | Reviews | Completed-trip reviews with transactional `avgRating` & `reviewCount` rollup on `Vehicle` |
| `/api/dashboard` | Dashboard | Role-scoped live DB KPIs, `pendingApprovals`, booking status distribution, and recent activity |

## Key Engineering Decisions

1. **No double booking under concurrency:** Bookings execute inside a PostgreSQL `Serializable` transaction checking `startDate <= requestedEnd AND endDate >= requestedStart` across active statuses (`PENDING`, `PAID`, `APPROVED`).
2. **Exact currency math:** Monetary columns use PostgreSQL `Decimal(10, 2)` and the server always computes `totalAmount = pricePerDay * totalDays`.
3. **Live DB auth verification:** `checkAuth` verifies JWT signature, confirms the user exists, blocks banned accounts immediately (`403`), and attaches the live database `role` so admin role changes take effect immediately.
4. **Safe Cloudinary asset lifecycle:** Replaced or deleted profile avatars and vehicle photos are deleted from Cloudinary **only after** the database write succeeds; failed requests roll back newly uploaded assets in `globalErrorHandler`.
5. **Denormalized `ownerId` + composite indexes:** Eliminates extra joins on owner dashboards and accelerates overlap queries (`[vehicleId, status, startDate, endDate]`) and catalog filters (`[type, city, isAvailable, pricePerDay]`).

## Demo Accounts (Seeded)

- **Admin:** `admin@drivegrid.com` / `Admin@1234`
- **Owner:** `owner@drivegrid.com` / `Owner@1234`
- **Customer:** `customer@drivegrid.com` / `Customer@1234`

## Setup

```bash
cp .env.example .env
npm install
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

## Live Links

- API Base URL: `https://drivegrid-server.vercel.app/api`
- Frontend URL: `https://drivegrid-client.vercel.app`
