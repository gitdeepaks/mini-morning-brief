import type { CardResponse } from "@mini-morning-brief/contracts";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { apiError, DATABASE_DOWN, startFakeApi, type Answer } from "../../test/start-fake-api";
import { BriefContent } from "./brief-content";

const ALPHA: CardResponse = {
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
    { name: "New 20-day high", level: "Info" },
  ],
  sentence: "The sentence from the API.",
  tradingDays: null,
};
const HORIZON: CardResponse = {
  ...ALPHA,
  status: "notEnoughHistory",
  symbol: "HORIZONAUTO",
  volumeRatio: null,
  twentyDayHigh: null,
  twentyDayLow: null,
  flags: [],
  tradingDays: 15,
};
const ONE_DAY: CardResponse = { ...HORIZON, previousClose: null, previousCloseDate: null, changePercent: null, tradingDays: 1 };
const NO_PRICE: CardResponse = { ...ONE_DAY, status: "noPriceData", symbol: "GANGAPHARMA", close: null, sentence: null, tradingDays: null };

const INSTRUMENTS: Answer = { status: 200, body: [{ symbol: "ALPHAENG", name: "Alpha Engineering Ltd", sector: "Capital Goods" }] };

async function render(answers: Record<string, Answer>) {
  return renderToStaticMarkup(await BriefContent({ apiUrl: await startFakeApi(answers) }));
}

// The page as a reader sees it, without tags.
async function readCards(...cards: CardResponse[]) {
  const html = await render({ "GET /brief": { status: 200, body: { date: "2026-12-17", cards } }, "GET /instruments": INSTRUMENTS });
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

test("a card shows close and change first, then flags with their level, the sentence and the other facts", async () => {
  expect(await readCards(ALPHA)).toBe(
    "Data as of 17 Dec 2026 ALPHAENG Alpha Engineering Ltd ₹1,412.71 +3.20% Caution: Notable move Info: New 20-day high " +
      "The sentence from the API. Previous close ₹1,368.91 on 16 Dec Volume 2.6 times the 20-day average " +
      "20-day high ₹1,385.55 20-day low ₹1,274.00",
  );
});

test("cards stay in the API's order", async () => {
  const text = await readCards(HORIZON, NO_PRICE, ALPHA);

  expect(text.match(/HORIZONAUTO|GANGAPHARMA|ALPHAENG/g)).toEqual(["HORIZONAUTO", "GANGAPHARMA", "ALPHAENG"]);
});

test("not enough history shows its days and leaves out the 20-day facts", async () => {
  expect(await readCards(HORIZON)).toContain(
    "HORIZONAUTO ₹1,412.71 +3.20% Not enough history (15 days) The sentence from the API. Previous close ₹1,368.91 on 16 Dec",
  );
  expect(await readCards(HORIZON)).not.toMatch(/Volume|20-day/);
});

test("a stock with one trading day has no change and no previous close", async () => {
  expect(await readCards(ONE_DAY)).toBe("Data as of 17 Dec 2026 HORIZONAUTO ₹1,412.71 Not enough history (1 day) The sentence from the API.");
});

test("a stock without a price says so and shows no facts", async () => {
  expect(await readCards(NO_PRICE)).toBe("Data as of 17 Dec 2026 GANGAPHARMA No price data for this date");
});

test("an empty watchlist says how to add a stock", async () => {
  expect(await readCards()).toBe("Data as of 17 Dec 2026 Your watchlist is empty. Add a stock to see its card here.");
});

test("the cards are still shown when only the names can't be loaded", async () => {
  const html = await render({ "GET /brief": { status: 200, body: { date: "2026-12-17", cards: [ALPHA] } } });

  expect(html).toContain("ALPHAENG");
  expect(html).not.toContain('role="alert"');
});

test("without any prices it shows the API's message", async () => {
  const html = await render({ "GET /brief": apiError(404, "NO_DATA_FOR_DATE", "There is no price data yet."), "GET /instruments": INSTRUMENTS });

  expect(html).toContain('role="alert"');
  expect(html).toContain("There is no price data yet.");
});

test("a database that is down shows one alert and no date", async () => {
  const html = await render({ ...DATABASE_DOWN, "GET /brief": apiError(500, "INTERNAL_ERROR", "Something went wrong.") });

  expect(html).toContain("The API or its database is unavailable.");
  expect(html).not.toContain("Data as of");
});
