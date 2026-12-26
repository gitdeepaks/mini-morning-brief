import { setTimeout } from "node:timers/promises";
import type { HealthResponse } from "@mini-morning-brief/contracts";
import express, { Router } from "express";
import { briefRoutes } from "./brief/brief-routes.js";
import type { PrismaClient } from "./generated/prisma/client.js";
import { ApiError } from "./http/api-error.js";
import { handleErrors, rejectUnknownRoute } from "./http/handle-errors.js";
import { watchlistRoutes } from "./watchlist/watchlist-routes.js";

// Shorter than the 5 seconds the web app waits for an answer.
const DATABASE_TIMEOUT_MS = 2000;

export function createApi(database: PrismaClient): Router {
  const api = Router();
  api.use(express.json());

  api.get("/health", async (_request, response) => {
    await checkDatabase(database);
    const body: HealthResponse = { status: "ok" };
    response.json(body);
  });
  api.use(watchlistRoutes(database));
  api.use(briefRoutes(database));

  api.use(rejectUnknownRoute);
  api.use(handleErrors);
  return api;
}

async function checkDatabase(database: PrismaClient): Promise<void> {
  const answered = await Promise.race([
    database.$queryRaw`SELECT 1`.then(() => true, () => false),
    // A database that hangs gives neither an answer nor an error.
    setTimeout(DATABASE_TIMEOUT_MS, false, { ref: false }),
  ]);
  if (!answered) throw new ApiError(503, "DATABASE_UNAVAILABLE", "The database can't be reached.");
}
