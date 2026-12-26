import { readFileSync } from "node:fs";
import { briefResponseSchema, type CardResponse } from "@mini-morning-brief/contracts";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { createDatabase } from "../database.js";
import { readPrices } from "../import/read-prices.js";
import { storePrices } from "../import/store-prices.js";
import { clearDatabase } from "../test/clear-database.js";
import { startApi } from "../test/start-api.js";
import { TEST_DATABASE_URL } from "../test/test-database-url.js";

const ALL_STOCKS = ["ALPHAENG", "BHARATCHEM", "CORALBANK", "DELTAPOWER", "EVERGREENFMCG", "FALCONIT", "GANGAPHARMA", "HORIZONAUTO"];

const database = createDatabase(TEST_DATABASE_URL);
let api: Awaited<ReturnType<typeof startApi>>;

beforeAll(async () => {
  api = await startApi(database);
});

afterAll(async () => {
  api.stop();
  await clearDatabase(database);
  await database.$disconnect();
});

async function get(path: string) {
  const response = await fetch(api.url + path);
  const body: unknown = await response.json();
  return { status: response.status, body };
}

async function getBrief(path: string) {
  const { status, body } = await get(path);
  expect(status).toBe(200);
  return briefResponseSchema.parse(body);
}

async function watch(symbols: string[]) {
  await database.watchlistItem.createMany({ data: symbols.map((symbol) => ({ symbol })) });
}

test("without any prices there is no latest date, so the answer is 404", async () => {
  await clearDatabase(database);

  expect(await get("/brief")).toMatchObject({ status: 404, body: { error: { code: "NO_DATA_FOR_DATE" } } });
});

describe("with the sample file imported", () => {
  beforeAll(async () => {
    await clearDatabase(database);
    const csvText = readFileSync(new URL("../../../../data/sample.csv", import.meta.url), "utf8");
    await storePrices(database, readPrices(csvText));
  });

  beforeEach(async () => {
    await database.watchlistItem.deleteMany();
  });

  test("17 Dec 2026 matches the expected result in DESIGN.md", async () => {
    await watch(ALL_STOCKS);

    const { date, cards } = await getBrief("/brief?date=2026-12-17");

    expect(date).toBe("2026-12-17");
    // Prices in paise. Volume ratios are the table's, shown with 1 decimal as on a card.
    expect(cards.map(tableRow)).toEqual([
      ["DELTAPOWER", 33743, "-6.40", "3.1", 36051, 33340, ["Large move", "Volume spike"]],
      ["FALCONIT", 163692, "5.78", "1.0", 159295, 149495, ["Large move", "New 20-day high"]],
      ["ALPHAENG", 141271, "3.20", "2.6", 138555, 127400, ["Notable move", "Volume spike", "New 20-day high"]],
      ["BHARATCHEM", 70229, "-0.85", "1.2", 70830, 67598, []],
      ["CORALBANK", 77140, "0.40", "0.9", 81170, 76832, []],
      ["GANGAPHARMA", 81695, "0.22", "1.2", 85676, 79381, []],
      ["HORIZONAUTO", 46644, "0.05", null, null, null, []],
      ["EVERGREENFMCG", 182750, "0.00", "1.1", 190364, 182512, []],
    ]);
    expect(cards.filter(({ status }) => status === "notEnoughHistory")).toMatchObject([{ symbol: "HORIZONAUTO", tradingDays: 15 }]);
  });

  test("a card has the previous close with its date, flag levels and the sentence", async () => {
    await watch(["ALPHAENG"]);

    expect(await get("/brief?date=2026-12-17")).toEqual({
      status: 200,
      body: {
        date: "2026-12-17",
        cards: [
          {
            status: "complete",
            symbol: "ALPHAENG",
            close: 141_271,
            previousClose: 136_891,
            previousCloseDate: "2026-12-16",
            changePercent: "3.20",
            volumeRatio: "2.6",
            twentyDayHigh: 138_555,
            twentyDayLow: 127_400,
            flags: [
              { name: "Notable move", level: "Caution" },
              { name: "Volume spike", level: "Caution" },
              { name: "New 20-day high", level: "Info" },
            ],
            sentence: "ALPHAENG closed at ₹1,412.71, up 3.20%, on 2.6 times its 20-day average volume.",
            tradingDays: null,
          },
        ],
      },
    });
  });

  test("on 4 Dec 2026 GANGAPHARMA has no row, so its card is last and every fact is null", async () => {
    await watch(ALL_STOCKS);

    const { cards } = await getBrief("/brief?date=2026-12-04");

    expect(cards).toHaveLength(8);
    expect(cards.filter(({ status }) => status === "noPriceData")).toHaveLength(1);
    expect(cards.at(-1)).toEqual({
      status: "noPriceData",
      symbol: "GANGAPHARMA",
      close: null,
      previousClose: null,
      previousCloseDate: null,
      changePercent: null,
      volumeRatio: null,
      twentyDayHigh: null,
      twentyDayLow: null,
      flags: [],
      sentence: null,
      tradingDays: null,
    });
  });

  test("without a date it uses the latest date in the data", async () => {
    await watch(["CORALBANK"]);

    expect(await getBrief("/brief")).toEqual(await getBrief("/brief?date=2026-12-17"));
  });

  test("an empty watchlist gives 200 with no cards", async () => {
    expect(await get("/brief?date=2026-12-17")).toEqual({ status: 200, body: { date: "2026-12-17", cards: [] } });
  });

  test("a date with no data for any stock gives 404", async () => {
    await watch(ALL_STOCKS);

    expect(await get("/brief?date=2026-12-05")).toEqual({
      status: 404,
      body: { error: { code: "NO_DATA_FOR_DATE", message: "No price data for 2026-12-05." } },
    });
  });

  test.each(["date=17-12-2026", "date=2026-02-30", "date=0000-01-01", "date=", "date=2026-12-17&date=2026-12-16"])(
    "?%s is a bad request",
    async (query) => {
      expect(await get(`/brief?${query}`)).toMatchObject({ status: 400, body: { error: { code: "BAD_REQUEST" } } });
    },
  );
});

function tableRow(card: CardResponse) {
  const flags = card.flags.map(({ name }) => name);
  return [card.symbol, card.close, card.changePercent, card.volumeRatio, card.twentyDayHigh, card.twentyDayLow, flags];
}
