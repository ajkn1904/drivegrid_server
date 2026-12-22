# DriveGrid Server

REST API for **DriveGrid** — a full-stack Car & Bike Rental platform built with Express 5, TypeScript, Prisma ORM (multi-file schema), PostgreSQL, JWT, Google OAuth verification, Zod 4, and SSLCommerz Sandbox.

## Problem Statement

Manual car and bike rentals suffer from double bookings, unverified payments, and unclear approval states. DriveGrid solves this with atomic date-overlap validation, server-verified online payments, and strict role-based dashboards.

## Roles & Permissions

- **CUSTOMER:** Browse vehicles, book dates, pay via SSLCommerz, cancel own pending/paid bookings, view history, leave reviews on completed trips, update profile.
- **OWNER:** Full CRUD on own vehicles, view/approve/complete/cancel bookings on own fleet, view earnings stats.
- **ADMIN:** Full user moderation (list, change role, block/unblock), manage all vehicles and bookings, inspect all verified payments, view platform revenue stats.

## API Modules

| Prefix | Module | Highlights |
| --- | --- | --- |
| `/api/auth` | Auth | Email/password register & login, Google ID token verification, refresh, logout, `/me` |
| `/api/users` | User | Profile update, Admin search/filter/sort/paginate users, role change, block/unblock |
| `/api/vehicles` | Vehicles | Public search/filter/sort/pagination + date-availability filter, Owner/Admin CRUD with ownership checks |
| `/api/bookings` | Bookings | Serializable no-double-booking transaction, server-computed pricing, role-based status workflow |
| `/api/payments` | Payments | SSLCommerz sandbox init, server-to-server validation, idempotent IPN, Admin payment ledger |
| `/api/reviews` | Reviews | Completed-trip reviews with transactional rating rollup on `Vehicle` |
| `/api/dashboard` | Dashboard | Role-scoped live DB KPIs, booking status distribution, and recent activity |

## Key Engineering Decisions

1. **No double booking under concurrency:** Bookings execute inside a PostgreSQL `Serializable` transaction (`prisma.$transaction(..., { isolationLevel: Serializable })`) checking `startDate <= requestedEnd AND endDate >= requestedStart` across active statuses (`PENDING`, `PAID`, `APPROVED`).
2. **Exact currency math:** Monetary columns use PostgreSQL `Decimal(10, 2)` instead of floating-point numbers, and the backend always calculates `totalAmount = pricePerDay * totalDays`.
3. **JWT verification with live DB check:** `checkAuth` verifies token signature, confirms the user exists, rejects blocked accounts immediately (`403`), and attaches the live database `role` so admin role changes take effect without waiting for token expiry.
4. **Denormalized `ownerId` + composite indexes:** Avoids extra joins on high-volume owner queries and accelerates overlap checks (`[vehicleId, status, startDate, endDate]`) and catalog filters (`[type, city, isAvailable, pricePerDay]`).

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

- API Base URL: `<add deployed server URL>`
- Frontend URL: `<add deployed client URL>`
