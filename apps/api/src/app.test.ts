import { createServer, type Server } from "node:http";
import { afterEach, expect, test } from "vitest";
import app from "./app.js";

let server: Server | undefined;

afterEach(() => {
  server?.close();
});

async function startApi(): Promise<string> {
  const started = createServer(app);
  server = started;
  await new Promise<void>((resolve) => started.listen(0, "127.0.0.1", resolve));
  const address = started.address();
  if (address === null || typeof address === "string") throw new Error("Expected a TCP address");
  return `http://127.0.0.1:${String(address.port)}`;
}

test("GET /health reports that the API is running", async () => {
  const apiUrl = await startApi();

  const response = await fetch(`${apiUrl}/health`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});
