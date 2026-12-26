import { PrismaPg } from "@prisma/adapter-pg";
import { z } from "zod";
import { PrismaClient, type Prisma } from "./generated/prisma/client.js";

export const databaseUrlSchema = z.url({ protocol: /^postgres(ql)?$/ });

export function createDatabase(connectionString: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

export function toPaise(rupees: Prisma.Decimal): number {
  return rupees.times(100).toNumber();
}

// A DATE column arrives as midnight UTC.
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
