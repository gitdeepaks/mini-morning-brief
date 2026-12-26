import { createServer } from "node:net";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { createDatabase } from "./database.js";
import { startApi } from "./test/start-api.js";
import { TEST_DATABASE_URL } from "./test/test-database-url.js";

// Nothing listens on port 1, so every query fails.
const UNREACHABLE_DATABASE_URL = "postgresql://brief:brief@localhost:1/none";

let api: Awaited<ReturnType<typeof startApi>> | undefined;

afterEach(() => {
  api?.stop();
  vi.restoreAllMocks();
});

async function request(databaseUrl: string, path: string, method = "GET") {
  api = await startApi(createDatabase(databaseUrl));
  const response = await fetch(api.url + path, { method });
  const answer: unknown = await response.json();
  return { status: response.status, body: answer };
}

test("GET /health is ok when the database answers", async () => {
  expect(await request(TEST_DATABASE_URL, "/health")).toEqual({ status: 200, body: { status: "ok" } });
});

test("GET /health gives 503 when the database doesn't answer", async () => {
  expect(await request(UNREACHABLE_DATABASE_URL, "/health")).toEqual({
    status: 503,
    body: { error: { code: "DATABASE_UNAVAILABLE", message: "The database can't be reached." } },
  });
});

test("GET /health gives 503 when the database accepts the connection but never answers", async () => {
  const silentDatabase = createServer();
  await new Promise<void>((resolve) => silentDatabase.listen(0, "127.0.0.1", resolve));
  onTestFinished(() => {
    silentDatabase.close();
  });
  const address = silentDatabase.address();
  if (address === null || typeof address === "string") throw new Error("Expected a TCP address");

  const answer = await request(`postgresql://brief:brief@127.0.0.1:${String(address.port)}/none`, "/health");

  expect(answer).toMatchObject({ status: 503, body: { error: { code: "DATABASE_UNAVAILABLE" } } });
});

test.each([
  ["path", "/nothing", "GET"],
  ["method on a known path", "/watchlist", "PUT"],
])("an unknown %s gives 404 in the shared error shape", async (_case, path, method) => {
  expect(await request(TEST_DATABASE_URL, path, method)).toEqual({
    status: 404,
    body: { error: { code: "NOT_FOUND", message: `No route for ${method} ${path}.` } },
  });
});

test("a path that can't be decoded is a bad request", async () => {
  expect(await request(TEST_DATABASE_URL, "/watchlist/%E0%A4%A", "DELETE")).toMatchObject({
    status: 400,
    body: { error: { code: "BAD_REQUEST" } },
  });
});

test("an unexpected error is logged, and the answer shows nothing about it", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);

  expect(await request(UNREACHABLE_DATABASE_URL, "/watchlist")).toEqual({
    status: 500,
    body: { error: { code: "INTERNAL_ERROR", message: "Something went wrong." } },
  });
  expect(log).toHaveBeenCalledOnce();
});
