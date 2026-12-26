import type { PrismaClient } from "../generated/prisma/client.js";

export async function clearDatabase(database: PrismaClient): Promise<void> {
  await database.watchlistItem.deleteMany();
  await database.dailyPrice.deleteMany();
  await database.instrument.deleteMany();
}
