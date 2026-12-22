import { Server } from "http";
import app from "./app";
import config from "./config";
import { prisma } from "./app/utils/prisma";

let server: Server;

async function shutdown(signal: string, exitCode = 0) {
  console.log(`${signal} received. Closing DriveGrid server...`);
  if (server) {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(exitCode);
    });
  } else {
    await prisma.$disconnect();
    process.exit(exitCode);
  }
}

async function bootstrap() {
  try {
    server = app.listen(config.port, () => {
      console.log(`DriveGrid Server running on http://localhost:${config.port}`);
    });

    process.on("SIGTERM", () => shutdown("SIGTERM", 0));
    process.on("SIGINT", () => shutdown("SIGINT", 0));
    process.on("unhandledRejection", (error) => {
      console.error("Unhandled Rejection:", error);
      shutdown("unhandledRejection", 1);
    });
    process.on("uncaughtException", (error) => {
      console.error("Uncaught Exception:", error);
      shutdown("uncaughtException", 1);
    });
  } catch (error) {
    console.error("Error during server startup:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

bootstrap();
