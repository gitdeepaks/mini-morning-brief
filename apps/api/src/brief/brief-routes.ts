import { briefQuerySchema, type BriefResponse } from "@mini-morning-brief/contracts";
import { Router } from "express";
import type { PrismaClient } from "../generated/prisma/client.js";
import { parseRequest } from "../http/parse-request.js";
import { getBrief } from "./brief-service.js";
import { toCardResponse } from "./to-card-response.js";

export function briefRoutes(database: PrismaClient): Router {
  const router = Router();

  router.get("/brief", async (request, response) => {
    const { date } = parseRequest(briefQuerySchema, request.query);
    const brief = await getBrief(database, date);
    const body: BriefResponse = { date: brief.date, cards: brief.cards.map(toCardResponse) };
    response.json(body);
  });

  return router;
}
