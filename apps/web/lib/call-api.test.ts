import { instrumentListSchema } from "@mini-morning-brief/contracts";
import { expect, test } from "vitest";
import { apiError, DATABASE_DOWN, NO_API, startFakeApi } from "../test/start-fake-api";
import { callApi } from "./call-api";
import { getHealth } from "./get-health";

const ALPHA = { symbol: "ALPHAENG", name: "Alpha Engineering Ltd", sector: "Capital Goods" };
const UNAVAILABLE = { ok: false, message: "The API or its database is unavailable. Please try again in a moment." };
const UNEXPECTED = { ok: false, message: "The API answered, but not in the expected format." };

test("an answer in the agreed shape gives its data", async () => {
  const apiUrl = await startFakeApi({ "GET /watchlist": { status: 200, body: [ALPHA] } });

  expect(await callApi(apiUrl, "/watchlist", instrumentListSchema)).toEqual({ ok: true, data: [ALPHA] });
});

test("an answer in another shape is not trusted", async () => {
  const apiUrl = await startFakeApi({ "GET /watchlist": { status: 200, body: [{ symbol: 5 }] } });

  expect(await callApi(apiUrl, "/watchlist", instrumentListSchema)).toEqual(UNEXPECTED);
});

test("an error the API explains keeps the API's message", async () => {
  const apiUrl = await startFakeApi({ "GET /watchlist": apiError(404, "UNKNOWN_SYMBOL", "No stock with symbol ABC.") });

  expect(await callApi(apiUrl, "/watchlist", instrumentListSchema)).toEqual({ ok: false, message: "No stock with symbol ABC." });
});

test("an error in another shape is unexpected", async () => {
  const apiUrl = await startFakeApi({ "GET /watchlist": { status: 404, body: "Not here" } });

  expect(await callApi(apiUrl, "/watchlist", instrumentListSchema)).toEqual(UNEXPECTED);
});

test("an API that can't be reached is unavailable", async () => {
  expect(await callApi(NO_API, "/watchlist", instrumentListSchema)).toEqual(UNAVAILABLE);
});

test("a failure while /health gives 503 is unavailable, not a format problem", async () => {
  const apiUrl = await startFakeApi(DATABASE_DOWN);

  expect(await getHealth(apiUrl)).toBe("unavailable");
  expect(await callApi(apiUrl, "/watchlist", instrumentListSchema)).toEqual(UNAVAILABLE);
});
