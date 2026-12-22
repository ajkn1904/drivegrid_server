import "dotenv/config";
import bcrypt from "bcryptjs";
import { AuthProvider, PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const saltRounds = Number(process.env.SALT_ROUND) || 12;

  const seedUsers = [
    {
      name: "DriveGrid Admin",
      email: "admin@drivegrid.com",
      password: process.env.SEED_ADMIN_PASSWORD || "Admin@1234",
      role: Role.ADMIN,
      phone: "+8801700000001",
    },
    {
      name: "Fleet Owner",
      email: "owner@drivegrid.com",
      password: process.env.SEED_OWNER_PASSWORD || "Owner@1234",
      role: Role.OWNER,
      phone: "+8801700000002",
    },
    {
      name: "Demo Customer",
      email: "customer@drivegrid.com",
      password: process.env.SEED_CUSTOMER_PASSWORD || "Customer@1234",
      role: Role.CUSTOMER,
      phone: "+8801700000003",
    },
  ];

  for (const item of seedUsers) {
    const passwordHash = await bcrypt.hash(item.password, saltRounds);
    await prisma.user.upsert({
      where: { email: item.email },
      update: {},
      create: {
        name: item.name,
        email: item.email,
        passwordHash,
        role: item.role,
        phone: item.phone,
        authProvider: AuthProvider.CREDENTIALS,
      },
    });
  }

  console.log("Seeded default users: admin, owner, customer.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
