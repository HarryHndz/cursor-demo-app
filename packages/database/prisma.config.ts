import { config } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "prisma/config";

const rootDir = dirname(fileURLToPath(import.meta.url));

config({ path: resolve(rootDir, ".env") });
config({ path: resolve(rootDir, "../backend/.env") });

const databaseUrl =
  process.env.DATABASE_URL ??
  "";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});
