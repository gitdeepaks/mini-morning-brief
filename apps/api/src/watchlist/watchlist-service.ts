import type { PrismaClient } from "../generated/prisma/client.js";
import { ApiError } from "../http/api-error.js";
import type { Instrument } from "../import/duplicates.js";
import { deleteWatchlistItem, findInstruments, findWatchlist, insertWatchlistItem } from "./watchlist-repository.js";

export function listInstruments(database: PrismaClient): Promise<Instrument[]> {
  return findInstruments(database);
}

export function listWatchlist(database: PrismaClient): Promise<Instrument[]> {
  return findWatchlist(database);
}

export async function addToWatchlist(database: PrismaClient, symbol: string): Promise<Instrument> {
  const added = await insertWatchlistItem(database, symbol);
  if (added === "unknown symbol") throw new ApiError(404, "UNKNOWN_SYMBOL", `No stock with symbol ${symbol}.`);
  if (added === "already there") throw new ApiError(409, "ALREADY_ON_WATCHLIST", `${symbol} is already on the watchlist.`);
  return added;
}

export async function removeFromWatchlist(database: PrismaClient, symbol: string): Promise<void> {
  const removed = await deleteWatchlistItem(database, symbol);
  if (!removed) throw new ApiError(404, "NOT_ON_WATCHLIST", `${symbol} is not on the watchlist.`);
}
