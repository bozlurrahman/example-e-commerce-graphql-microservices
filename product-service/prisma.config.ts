import path from "node:path";
import { defineConfig } from "prisma/config";
import * as dotenv from 'dotenv';
dotenv.config();

export default defineConfig({
  // earlyAccess: true,
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
    seed: "ts-node prisma/seed.ts", 
  },
  datasource: {
    url: process.env.PRODUCT_DATABASE_URL!,
  },
});
