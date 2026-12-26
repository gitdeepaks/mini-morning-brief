import type { HealthResponse } from "@mini-morning-brief/contracts";
import express, { Router } from "express";
import { briefRoutes } from "./brief/brief-routes.js";
import type { PrismaClient } from "./generated/prisma/client.js";
import { ApiError } from "./http/api-error.js";
import { handleErrors, rejectUnknownRoute } from "./http/handle-errors.js";
import { watchlistRoutes } from "./watchlist/watchlist-routes.js";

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
  try {
    await database.$queryRaw`SELECT 1`;
  } catch {
    throw new ApiError(503, "DATABASE_UNAVAILABLE", "The database can't be reached.");
  }
}
