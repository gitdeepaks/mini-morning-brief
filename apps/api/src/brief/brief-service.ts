import type { PrismaClient } from "../generated/prisma/client.js";
import { ApiError } from "../http/api-error.js";
import { findDateWithData, findWatchlistHistories } from "./brief-repository.js";
import { buildBrief } from "./build-brief.js";
import type { Brief } from "./types.js";

export async function getBrief(database: PrismaClient, requestedDate: string | undefined): Promise<Brief> {
  const briefDate = await findDateWithData(database, requestedDate);
  if (briefDate === null) {
    const message = requestedDate === undefined ? "There is no price data yet." : `No price data for ${requestedDate}.`;
    throw new ApiError(404, "NO_DATA_FOR_DATE", message);
  }
  return buildBrief(await findWatchlistHistories(database, briefDate), briefDate);
}
