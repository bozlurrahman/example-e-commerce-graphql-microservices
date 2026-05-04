import path from "node:path";
import { defineConfig } from "prisma/config";
import * as dotenv from 'dotenv';
dotenv.config();

export default defineConfig({
  // earlyAccess: true,
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
  },
  datasource: {
    url: process.env.ORDER_DATABASE_URL!,
  },
});
