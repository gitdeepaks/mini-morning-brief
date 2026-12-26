import { describe, expect, test } from "vitest";
import { BRIEF_DATE, plainDays, sampleStocks, stockWith } from "../test/brief-data.js";
import { calculateFacts } from "./calculate-facts.js";

describe("the expected result for 17 Dec 2026 in DESIGN.md", () => {
  // Volume ratios are the table's, shown with 1 decimal as on a card.
  test.each([
    ["DELTAPOWER", 33743, "-6.40", "3.1", 36051, 33340],
    ["FALCONIT", 163692, "5.78", "1.0", 159295, 149495],
    ["ALPHAENG", 141271, "3.20", "2.6", 138555, 127400],
    ["BHARATCHEM", 70229, "-0.85", "1.2", 70830, 67598],
    ["CORALBANK", 77140, "0.40", "0.9", 81170, 76832],
    ["GANGAPHARMA", 81695, "0.22", "1.2", 85676, 79381],
    ["EVERGREENFMCG", 182750, "0.00", "1.1", 190364, 182512],
  ])("%s", (symbol, close, changePercent, volumeRatio, high, low) => {
    const [stock = stockWith(0, [])] = sampleStocks(BRIEF_DATE).filter((sample) => sample.symbol === symbol);

    expect(calculateFacts(stock, BRIEF_DATE)).toMatchObject({ close, changePercent, volumeRatio, window: { high, low } });
  });

  test("HORIZONAUTO has a day change but no window", () => {
    const [stock = stockWith(0, [])] = sampleStocks(BRIEF_DATE).filter(({ symbol }) => symbol === "HORIZONAUTO");

    expect(calculateFacts(stock, BRIEF_DATE)).toMatchObject({
      close: 46644,
      changePercent: "0.05",
      volumeRatio: null,
      window: null,
    });
  });
});

test("the window is the 20 days before the brief date, without the brief date", () => {
  const stock = stockWith(21, [{ close: 10_500, volume: 300 }, {}, { close: 10_200 }, { close: 9_900 }]);

  expect(calculateFacts(stock, BRIEF_DATE)).toEqual({
    close: 10_500,
    volume: 300,
    previousClose: { date: "2026-12-16", close: 10_000 },
    window: { high: 10_200, low: 9_900, volumeSum: 2_000 },
    changePercent: "5.00",
    volumeRatio: "3.0",
  });
});

test("the oldest day of the window counts, and the day before it doesn't", () => {
  const days = plainDays(22);
  const stock = { symbol: "TEST", days: [...days.slice(0, 20), { date: "2026-11-27", close: 10_300, volume: 200 }, { date: "2026-11-26", close: 99_999, volume: 9_999 }] };

  expect(calculateFacts(stock, BRIEF_DATE)?.window).toEqual({ high: 10_300, low: 10_000, volumeSum: 2_100 });
});

test("20 trading days are not enough for a window, 21 are", () => {
  expect(calculateFacts(stockWith(20, []), BRIEF_DATE)).toMatchObject({ window: null, volumeRatio: null, changePercent: "0.00" });
  expect(calculateFacts(stockWith(21, []), BRIEF_DATE)).toMatchObject({ window: { volumeSum: 2_000 }, volumeRatio: "1.0" });
});

test("one trading day has no previous close and no day change", () => {
  expect(calculateFacts(stockWith(1, []), BRIEF_DATE)).toEqual({
    close: 10_000,
    volume: 100,
    previousClose: null,
    window: null,
    changePercent: null,
    volumeRatio: null,
  });
});

test("after a gap, the previous close is from the last trading day, with its date", () => {
  const stock = stockWith(2, [{ close: 10_100 }, { date: "2026-12-11" }]);

  expect(calculateFacts(stock, BRIEF_DATE)).toMatchObject({
    previousClose: { date: "2026-12-11", close: 10_000 },
    changePercent: "1.00",
  });
});

test("no row on the brief date gives no facts, even with older rows", () => {
  expect(calculateFacts(stockWith(21, []), "2026-12-18")).toBeNull();
  expect(calculateFacts(stockWith(0, []), BRIEF_DATE)).toBeNull();
});

test("an average volume of 0 gives no volume ratio", () => {
  const stock = { symbol: "TEST", days: plainDays(21).map((day, index) => ({ ...day, volume: index === 0 ? 500 : 0 })) };

  expect(calculateFacts(stock, BRIEF_DATE)).toMatchObject({ volume: 500, window: { volumeSum: 0 }, volumeRatio: null });
});

// From a previous close of ₹1,000.00, one paisa is 0.001%.
test.each([
  ["4.996% up", 104_996, "4.99"],
  ["4.996% down", 95_004, "-4.99"],
  ["exactly 5% up", 105_000, "5.00"],
  ["exactly 5% down", 95_000, "-5.00"],
  ["1.996% up", 101_996, "1.99"],
  ["1.996% down", 98_004, "-1.99"],
  ["exactly 2% up", 102_000, "2.00"],
  ["1.236% up, away from a limit", 101_236, "1.24"],
  ["1.236% down, away from a limit", 98_764, "-1.24"],
  ["1.234% up, away from a limit", 101_234, "1.23"],
  ["0.004% up", 100_004, "0.00"],
  ["0.004% down, without a minus sign", 99_996, "0.00"],
])("shows a day change of %s", (_change, close, changePercent) => {
  expect(calculateFacts(stockWith(2, [{ close }, { close: 100_000 }]), BRIEF_DATE)?.changePercent).toBe(changePercent);
});

// The average volume is 100, so a volume of 196 is a ratio of 1.96.
test.each([
  [196, "1.9"],
  [199, "1.9"],
  [200, "2.0"],
  [194, "1.9"],
  [264, "2.6"],
  [306, "3.1"],
])("shows a volume of %i on an average of 100 as %s times", (volume, volumeRatio) => {
  expect(calculateFacts(stockWith(21, [{ volume }]), BRIEF_DATE)?.volumeRatio).toBe(volumeRatio);
});
