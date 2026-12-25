import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";
import { z } from "zod";

if (existsSync(".env")) process.loadEnvFile();

const { DATABASE_URL: url } = z.object({ DATABASE_URL: z.url().optional() }).parse(process.env);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // `prisma generate` runs on every install, where no database address is set.
  ...(url === undefined ? {} : { datasource: { url } }),
});
