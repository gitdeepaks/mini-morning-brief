import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { createDatabase } from "../database.js";
import { clearDatabase } from "../test/clear-database.js";
import { startApi } from "../test/start-api.js";
import { TEST_DATABASE_URL } from "../test/test-database-url.js";

const ALPHA = { symbol: "ALPHAENG", name: "Alpha Engineering Ltd", sector: "Capital Goods" };
const CORAL = { symbol: "CORALBANK", name: "Coral Bank Ltd", sector: "Banking" };

const database = createDatabase(TEST_DATABASE_URL);
let api: Awaited<ReturnType<typeof startApi>>;

beforeAll(async () => {
  api = await startApi(database);
});

beforeEach(async () => {
  await clearDatabase(database);
  await database.instrument.createMany({ data: [CORAL, ALPHA] });
});

afterAll(async () => {
  api.stop();
  await clearDatabase(database);
  await database.$disconnect();
});

async function get(path: string) {
  const response = await fetch(api.url + path);
  const answer: unknown = await response.json();
  return { status: response.status, body: answer };
}

async function post(body: string) {
  const response = await fetch(`${api.url}/watchlist`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
  const answer: unknown = await response.json();
  return { status: response.status, body: answer };
}

function add(symbol: string) {
  return post(JSON.stringify({ symbol }));
}

function remove(symbol: string) {
  return fetch(`${api.url}/watchlist/${symbol}`, { method: "DELETE" });
}

test("GET /instruments lists every stock by symbol", async () => {
  expect(await get("/instruments")).toEqual({ status: 200, body: [ALPHA, CORAL] });
});

test("GET /watchlist is an empty list at first", async () => {
  expect(await get("/watchlist")).toEqual({ status: 200, body: [] });
});

test("an added stock is returned and is then on the watchlist", async () => {
  expect(await add("CORALBANK")).toEqual({ status: 201, body: CORAL });
  await add("ALPHAENG");

  expect(await get("/watchlist")).toEqual({ status: 200, body: [ALPHA, CORAL] });
});

test("symbols are trimmed and upper-cased when adding and removing", async () => {
  expect(await add("  alphaeng ")).toEqual({ status: 201, body: ALPHA });
  expect((await remove("%20alphaeng%20")).status).toBe(204);

  expect(await get("/watchlist")).toEqual({ status: 200, body: [] });
});

test.each([
  ["no symbol", "{}"],
  ["an empty symbol", '{"symbol":"  "}'],
  ["a symbol that isn't text", '{"symbol":5}'],
  ["a NUL character, which Postgres can't store", String.raw`{"symbol":"A\u0000"}`],
  ["broken JSON", '{"symbol":'],
  ["no body", ""],
])("adding with %s is a bad request", async (_case, body) => {
  expect(await post(body)).toMatchObject({ status: 400, body: { error: { code: "BAD_REQUEST" } } });
});

test("adding an unknown symbol gives 404", async () => {
  expect(await add("abc")).toEqual({
    status: 404,
    body: { error: { code: "UNKNOWN_SYMBOL", message: "No stock with symbol ABC." } },
  });
});

test("adding a stock twice gives 409 and keeps it once", async () => {
  await add("ALPHAENG");

  expect(await add("ALPHAENG")).toEqual({
    status: 409,
    body: { error: { code: "ALREADY_ON_WATCHLIST", message: "ALPHAENG is already on the watchlist." } },
  });
  expect(await get("/watchlist")).toEqual({ status: 200, body: [ALPHA] });
});

test("of two requests that add the same stock at the same moment, one succeeds and the other gets 409", async () => {
  const answers = await Promise.all([add("ALPHAENG"), add("ALPHAENG")]);

  expect(answers.map(({ status }) => status).sort()).toEqual([201, 409]);
  expect(await database.watchlistItem.count()).toBe(1);
});

test("removing a stock answers 204 without a body and leaves the others", async () => {
  await add("ALPHAENG");
  await add("CORALBANK");

  const response = await remove("ALPHAENG");

  expect([response.status, await response.text()]).toEqual([204, ""]);
  expect(await get("/watchlist")).toEqual({ status: 200, body: [CORAL] });
});

test.each([
  ["a stock that isn't on the watchlist", "ALPHAENG"],
  ["an unknown symbol", "ABC"],
  ["a NUL character", "%00"],
])("removing %s gives 404", async (_case, symbol) => {
  const response = await remove(symbol);

  expect(response.status).toBe(404);
  expect(await response.json()).toMatchObject({ error: { code: "NOT_ON_WATCHLIST" } });
});
