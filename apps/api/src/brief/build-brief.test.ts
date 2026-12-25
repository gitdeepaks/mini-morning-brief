import { expect, test } from "vitest";
import { BRIEF_DATE, sampleStocks, stockWith } from "../test/brief-data.js";
import { buildBrief } from "./build-brief.js";
import type { Card } from "./types.js";

function flagNames(card: Card): string[] {
  return card.status === "noPriceData" ? [] : card.flags.map(({ name }) => name);
}

test("the sample file gives the expected cards, order and flags for 17 Dec 2026", () => {
  const brief = buildBrief(sampleStocks(BRIEF_DATE), BRIEF_DATE);

  expect(brief.date).toBe("2026-12-17");
  expect(brief.cards.map((card) => [card.symbol, card.status, flagNames(card)])).toEqual([
    ["DELTAPOWER", "complete", ["Large move", "Volume spike"]],
    ["FALCONIT", "complete", ["Large move", "New 20-day high"]],
    ["ALPHAENG", "complete", ["Notable move", "Volume spike", "New 20-day high"]],
    ["BHARATCHEM", "complete", []],
    ["CORALBANK", "complete", []],
    ["GANGAPHARMA", "complete", []],
    ["HORIZONAUTO", "notEnoughHistory", []],
    ["EVERGREENFMCG", "complete", []],
  ]);
});

test("a card carries the stock's facts, previous close and sentence", () => {
  const { cards } = buildBrief(sampleStocks(BRIEF_DATE), BRIEF_DATE);

  expect(cards.find(({ symbol }) => symbol === "ALPHAENG")).toMatchObject({
    facts: {
      close: 141_271,
      previousClose: { date: "2026-12-16", close: 136_891 },
      window: { high: 138_555, low: 127_400 },
      changePercent: "3.20",
      volumeRatio: "2.6",
    },
    sentence: "ALPHAENG closed at ₹1,412.71, up 3.20%, on 2.6 times its 20-day average volume.",
  });
});

test("HORIZONAUTO shows its 15 trading days", () => {
  const { cards } = buildBrief(sampleStocks(BRIEF_DATE), BRIEF_DATE);

  expect(cards.find(({ symbol }) => symbol === "HORIZONAUTO")).toMatchObject({ status: "notEnoughHistory", tradingDays: 15 });
});

test("20 trading days are not enough history, 21 are", () => {
  const { cards } = buildBrief([stockWith(20, [], "TWENTY"), stockWith(21, [], "TWENTYONE")], BRIEF_DATE);

  expect(cards).toMatchObject([
    { symbol: "TWENTY", status: "notEnoughHistory", tradingDays: 20, flags: [] },
    { symbol: "TWENTYONE", status: "complete", flags: [] },
  ]);
});

test("on 4 Dec GANGAPHARMA has older rows but no price that day, so its card is last and has no facts", () => {
  const { cards } = buildBrief(sampleStocks("2026-12-04"), "2026-12-04");

  expect(cards).toHaveLength(8);
  expect(cards.at(-1)).toEqual({ status: "noPriceData", symbol: "GANGAPHARMA" });
});

test("a stock with one trading day comes after those with a day change and before those with no price data", () => {
  const stocks = [stockWith(0, [], "AAA"), stockWith(1, [], "BBB"), stockWith(21, [], "CCC")];

  expect(buildBrief(stocks, BRIEF_DATE).cards).toMatchObject([
    { symbol: "CCC", status: "complete" },
    { symbol: "BBB", status: "notEnoughHistory", tradingDays: 1 },
    { symbol: "AAA", status: "noPriceData" },
  ]);
});

test("an empty watchlist gives no cards", () => {
  expect(buildBrief([], BRIEF_DATE)).toEqual({ date: BRIEF_DATE, cards: [] });
});
