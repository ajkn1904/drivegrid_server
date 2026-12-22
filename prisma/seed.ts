import "dotenv/config";
import bcrypt from "bcryptjs";
import {
  AuthProvider,
  FuelType,
  PrismaClient,
  Role,
  Transmission,
  VehicleType,
} from "@prisma/client";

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

  const owner = await prisma.user.findUniqueOrThrow({
    where: { email: "owner@drivegrid.com" },
    select: { id: true },
  });

  const sampleVehicles = [
    {
      title: "Toyota Corolla Axio Hybrid",
      brand: "Toyota",
      model: "Corolla Axio",
      year: 2022,
      type: VehicleType.CAR,
      transmission: Transmission.AUTOMATIC,
      fuelType: FuelType.HYBRID,
      seats: 5,
      city: "Dhaka",
      address: "Banani Road 11, Dhaka",
      pricePerDay: 4500,
      plateNumber: "DHK-GA-11-2022",
      description:
        "Fuel-efficient hybrid sedan ideal for city commutes and business travel with clean interior and full AC.",
      images: [
        "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Honda Civic Touring Sedan",
      brand: "Honda",
      model: "Civic",
      year: 2023,
      type: VehicleType.CAR,
      transmission: Transmission.AUTOMATIC,
      fuelType: FuelType.PETROL,
      seats: 5,
      city: "Dhaka",
      address: "Gulshan 2 Circle, Dhaka",
      pricePerDay: 6500,
      plateNumber: "DHK-GA-23-4501",
      description:
        "Modern executive sedan with advanced safety assist, spacious cabin, and smooth highway handling.",
      images: [
        "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Toyota Land Cruiser Prado",
      brand: "Toyota",
      model: "Prado TX",
      year: 2021,
      type: VehicleType.CAR,
      transmission: Transmission.AUTOMATIC,
      fuelType: FuelType.DIESEL,
      seats: 7,
      city: "Chattogram",
      address: "GEC More, Chattogram",
      pricePerDay: 11500,
      plateNumber: "CTG-GHA-19-8821",
      description:
        "Premium 7-seater SUV suited for family highway trips, hill tracks, and corporate delegation transport.",
      images: [
        "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Hyundai Elantra Executive",
      brand: "Hyundai",
      model: "Elantra",
      year: 2022,
      type: VehicleType.CAR,
      transmission: Transmission.AUTOMATIC,
      fuelType: FuelType.PETROL,
      seats: 5,
      city: "Sylhet",
      address: "Zindabazar Main Road, Sylhet",
      pricePerDay: 5200,
      plateNumber: "SYL-GA-14-3320",
      description:
        "Comfortable touring sedan with large trunk space, ideal for airport pickup and Sylhet sightseeing.",
      images: [
        "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Yamaha R15 V4 Sport",
      brand: "Yamaha",
      model: "R15 V4",
      year: 2023,
      type: VehicleType.BIKE,
      transmission: Transmission.MANUAL,
      fuelType: FuelType.PETROL,
      seats: 2,
      city: "Dhaka",
      address: "Dhanmondi 27, Dhaka",
      pricePerDay: 1600,
      plateNumber: "DHK-LA-44-7712",
      description:
        "Well-maintained sport bike with dual-channel ABS, crisp handling, and complimentary certified helmet.",
      images: [
        "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Royal Enfield Classic 350",
      brand: "Royal Enfield",
      model: "Classic 350",
      year: 2024,
      type: VehicleType.BIKE,
      transmission: Transmission.MANUAL,
      fuelType: FuelType.PETROL,
      seats: 2,
      city: "Cox's Bazar",
      address: "Kolatoli Marine Drive, Cox's Bazar",
      pricePerDay: 2200,
      plateNumber: "CXB-LA-12-9010",
      description:
        "Iconic cruiser built for scenic Marine Drive rides with relaxed ergonomics and touring luggage rack.",
      images: [
        "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Suzuki Gixxer SF 155",
      brand: "Suzuki",
      model: "Gixxer SF",
      year: 2022,
      type: VehicleType.BIKE,
      transmission: Transmission.MANUAL,
      fuelType: FuelType.PETROL,
      seats: 2,
      city: "Chattogram",
      address: "Agrabad Commercial Area, Chattogram",
      pricePerDay: 1300,
      plateNumber: "CTG-LA-31-6642",
      description:
        "Economical faired commuter bike with great mileage, responsive brakes, and fresh service record.",
      images: [
        "https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Nissan Leaf Electric Hatch",
      brand: "Nissan",
      model: "Leaf",
      year: 2023,
      type: VehicleType.CAR,
      transmission: Transmission.AUTOMATIC,
      fuelType: FuelType.ELECTRIC,
      seats: 5,
      city: "Dhaka",
      address: "Uttara Sector 7, Dhaka",
      pricePerDay: 4800,
      plateNumber: "DHK-EV-01-9940",
      description:
        "Zero-emission electric hatchback with quiet ride, fast charging cable included, and smart infotainment.",
      images: [
        "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80",
      ],
    },
  ];

  for (const vehicle of sampleVehicles) {
    await prisma.vehicle.upsert({
      where: { plateNumber: vehicle.plateNumber },
      update: {},
      create: {
        ...vehicle,
        ownerId: owner.id,
      },
    });
  }

  console.log("Seeded default users and sample vehicles.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
