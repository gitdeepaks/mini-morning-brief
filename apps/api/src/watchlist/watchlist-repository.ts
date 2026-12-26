import { Prisma, type PrismaClient } from "../generated/prisma/client.js";
import type { Instrument } from "../import/duplicates.js";

export function findInstruments(database: PrismaClient): Promise<Instrument[]> {
  return database.instrument.findMany({ orderBy: { symbol: "asc" } });
}

export function findWatchlist(database: PrismaClient): Promise<Instrument[]> {
  return database.instrument.findMany({ where: { watchlistItem: { isNot: null } }, orderBy: { symbol: "asc" } });
}

// The keys in Postgres decide, not a check beforehand, so two requests at once can't both succeed.
export async function insertWatchlistItem(
  database: PrismaClient,
  symbol: string,
): Promise<Instrument | "unknown symbol" | "already there"> {
  try {
    const { instrument } = await database.watchlistItem.create({ data: { symbol }, select: { instrument: true } });
    return instrument;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return "already there";
      if (error.code === "P2003") return "unknown symbol";
    }
    throw error;
  }
}

export async function deleteWatchlistItem(database: PrismaClient, symbol: string): Promise<boolean> {
  const { count } = await database.watchlistItem.deleteMany({ where: { symbol } });
  return count > 0;
}
