import { addToWatchlistRequestSchema, symbolSchema, type InstrumentResponse } from "@mini-morning-brief/contracts";
import { Router } from "express";
import type { PrismaClient } from "../generated/prisma/client.js";
import { ApiError } from "../http/api-error.js";
import { parseRequest } from "../http/parse-request.js";
import { addToWatchlist, listInstruments, listWatchlist, removeFromWatchlist } from "./watchlist-service.js";

export function watchlistRoutes(database: PrismaClient): Router {
  const router = Router();

  router.get("/instruments", async (_request, response) => {
    const body: InstrumentResponse[] = await listInstruments(database);
    response.json(body);
  });

  router.get("/watchlist", async (_request, response) => {
    const body: InstrumentResponse[] = await listWatchlist(database);
    response.json(body);
  });

  router.post("/watchlist", async (request, response) => {
    const { symbol } = parseRequest(addToWatchlistRequestSchema, request.body);
    const body: InstrumentResponse = await addToWatchlist(database, symbol);
    response.status(201).json(body);
  });

  router.delete("/watchlist/:symbol", async (request, response) => {
    const symbol = symbolSchema.safeParse(request.params.symbol);
    // A symbol that can't exist can't be on the watchlist either.
    if (!symbol.success) throw new ApiError(404, "NOT_ON_WATCHLIST", "This symbol is not on the watchlist.");
    await removeFromWatchlist(database, symbol.data);
    response.status(204).end();
  });

  return router;
}
