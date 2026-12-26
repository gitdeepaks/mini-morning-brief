import { createServer } from "node:http";
import express from "express";
import { createApi } from "../create-api.js";
import type { PrismaClient } from "../generated/prisma/client.js";

export async function startApi(database: PrismaClient): Promise<{ url: string; stop: () => void }> {
  const server = createServer(express().use(createApi(database)));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("Expected a TCP address");
  const stop = () => {
    server.close();
    server.closeAllConnections();
  };
  return { url: `http://127.0.0.1:${String(address.port)}`, stop };
}
