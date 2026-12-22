# DriveGrid Server

REST API for **DriveGrid** — a full-stack Car & Bike Rental platform built with Express 5, TypeScript, Prisma ORM, and PostgreSQL.

## Folder Structure

```text
drivegrid_server/
├── prisma/                    # Multi-file Prisma schema & seed
│   ├── schema.prisma
│   ├── enum.prisma
│   ├── user.prisma
│   ├── vehicle.prisma
│   ├── booking.prisma
│   ├── payment.prisma
│   ├── review.prisma
│   └── seed.ts
└── src/
    ├── server.ts              # HTTP bootstrap & graceful shutdown
    ├── app.ts                 # Express middleware & route mounting
    ├── config/                # Env config, Cloudinary & Multer
    └── app/
        ├── errors/            # Custom AppError class
        ├── helpers/           # Pagination, pick, cookie & Zod helpers
        ├── interfaces/        # Shared TS types & Express augmentation
        ├── middlewares/       # checkAuth, validationRequest, error & 404
        ├── modules/           # Feature modules (auth, user, vehicles, bookings, payment, sslCommerz, reviews, dashboard)
        ├── routes/            # Central API route registry
        └── utils/             # Prisma singleton, JWT, catchAsync, sendResponse
```
