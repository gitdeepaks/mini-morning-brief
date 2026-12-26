import { expect, test } from "vitest";
import { compareCards } from "./compare-cards.js";
import type { Card, Facts, Flag } from "./types.js";

const LARGE: Flag = { name: "Large move", level: "Critical" };
const NOTABLE: Flag = { name: "Notable move", level: "Caution" };
const SPIKE: Flag = { name: "Volume spike", level: "Caution" };
const HIGH: Flag = { name: "New 20-day high", level: "Info" };

function factsFor(previousClose: number | null, close: number): Facts {
  return {
    close,
    volume: 100,
    previousClose: previousClose === null ? null : { date: "2026-12-16", close: previousClose },
    window: { high: 1_000_000, low: 1, volumeSum: 2_000 },
    // The same on every card, so an order decided on rounded text fails.
    changePercent: previousClose === null ? null : "1.00",
    volumeRatio: "1.0",
  };
}

function complete(symbol: string, flags: Flag[], previousClose: number, close: number): Card {
  return { status: "complete", symbol, facts: factsFor(previousClose, close), flags, sentence: "" };
}

function shortHistory(symbol: string, previousClose: number | null, close: number): Card {
  const facts = { ...factsFor(previousClose, close), window: null, volumeRatio: null };
  return { status: "notEnoughHistory", symbol, facts, flags: [], sentence: "", tradingDays: previousClose === null ? 1 : 15 };
}

function noPriceData(symbol: string): Card {
  return { status: "noPriceData", symbol };
}

// Sorts from both directions, so an order that only survives from the input fails.
function expectOrder(...cards: Card[]) {
  expect([...cards].sort(compareCards)).toEqual(cards);
  expect([...cards].reverse().sort(compareCards)).toEqual(cards);
}

test("the highest flag level comes first: Critical, Caution, Info, none", () => {
  expectOrder(
    complete("D", [LARGE], 10_000, 10_500),
    complete("C", [SPIKE], 10_000, 10_010),
    complete("B", [HIGH], 10_000, 10_050),
    complete("A", [], 10_000, 10_190),
  );
});

test("a card's highest flag decides, not its first or how many it has", () => {
  expectOrder(
    complete("C", [NOTABLE], 10_000, 10_400),
    complete("B", [HIGH, SPIKE], 10_000, 10_100),
    complete("A", [HIGH], 10_000, 10_150),
  );
});

test("within a level the larger day change comes first, ignoring its sign", () => {
  expectOrder(
    complete("C", [NOTABLE], 10_000, 9_600),
    complete("B", [NOTABLE], 10_000, 10_300),
    complete("A", [NOTABLE], 10_000, 9_750),
  );
});

test("the size is the percentage, not the rupees", () => {
  expectOrder(complete("B", [], 10_000, 10_100), complete("A", [], 100_000, 100_500));
});

test("day changes that round to the same percentage are still compared exactly", () => {
  // 100 paise on 29,999 is slightly more than 100 paise on 30,000. Both show as 0.33%.
  expectOrder(complete("B", [], 29_999, 30_099), complete("A", [], 30_000, 30_100));
});

test("day changes are compared exactly for prices near the import limit", () => {
  // B moved more, by 1 part in about 8,100,000,000,000,000,000,000.
  expectOrder(
    complete("B", [], 900_000_000_101, 909_000_000_102),
    complete("A", [], 900_000_000_001, 909_000_000_001),
  );
});

test("equal day changes go by symbol, A to Z, at any price and in either direction", () => {
  expectOrder(
    complete("A", [NOTABLE], 20_000, 20_600),
    complete("B", [NOTABLE], 10_000, 9_700),
    complete("C", [NOTABLE], 10_000, 10_300),
  );
});

test("a stock without enough history sorts in the none group by its day change", () => {
  expectOrder(
    complete("D", [HIGH], 10_000, 10_010),
    complete("C", [], 10_000, 10_150),
    shortHistory("B", 10_000, 10_100),
    complete("A", [], 10_000, 10_050),
  );
});

test("a stock without a day change comes after an unchanged one and before no price data", () => {
  expectOrder(complete("C", [], 10_000, 10_000), shortHistory("B", null, 10_000), noPriceData("A"));
});

test("stocks without a day change, and stocks without price data, go by symbol", () => {
  expectOrder(shortHistory("A", null, 10_000), shortHistory("B", null, 20_000), noPriceData("A2"), noPriceData("B2"));
});
