import { expect, test } from "vitest";
import { sentenceFor } from "./sentence-for.js";
import type { Facts } from "./types.js";

const ALPHAENG: Facts = {
  close: 141_271,
  volume: 468_000,
  previousClose: { date: "2026-12-16", close: 136_891 },
  window: { high: 138_555, low: 127_400, volumeSum: 3_542_520 },
  changePercent: "3.20",
  volumeRatio: "2.6",
};

test("a stock that went up: the example in DESIGN.md", () => {
  expect(sentenceFor("ALPHAENG", ALPHAENG)).toBe(
    "ALPHAENG closed at ₹1,412.71, up 3.20%, on 2.6 times its 20-day average volume.",
  );
});

test("a stock that went down says down, without a minus sign", () => {
  const facts = { ...ALPHAENG, close: 33_743, previousClose: { date: "2026-12-16", close: 36_051 }, changePercent: "-6.40", volumeRatio: "3.1" };

  expect(sentenceFor("DELTAPOWER", facts)).toBe(
    "DELTAPOWER closed at ₹337.43, down 6.40%, on 3.1 times its 20-day average volume.",
  );
});

test.each([
  ["the price rose by 3 paise", 182_747],
  ["the price fell by 3 paise", 182_753],
  ["the price is the same", 182_750],
])("says little changed (0.00) when %s", (_move, previousClose) => {
  const facts = { ...ALPHAENG, close: 182_750, previousClose: { date: "2026-12-16", close: previousClose }, changePercent: "0.00", volumeRatio: "1.1" };

  expect(sentenceFor("EVERGREENFMCG", facts)).toBe(
    "EVERGREENFMCG closed at ₹1,827.50, little changed (0.00%), on 1.1 times its 20-day average volume.",
  );
});

test("just below a limit it shows 4.99% and 1.9 times, the same as the card", () => {
  const facts = { ...ALPHAENG, close: 104_996, volume: 196, previousClose: { date: "2026-12-16", close: 100_000 }, window: { high: 200_000, low: 50_000, volumeSum: 2_000 }, changePercent: "4.99", volumeRatio: "1.9" };

  expect(sentenceFor("TEST", facts)).toBe("TEST closed at ₹1,049.96, up 4.99%, on 1.9 times its 20-day average volume.");
});

test.each([
  [5, "₹0.05"],
  [100_000, "₹1,000.00"],
  [12_345_678, "₹1,23,456.78"],
  [1_234_567_890, "₹1,23,45,678.90"],
])("a close of %i paise is written %s", (close, price) => {
  expect(sentenceFor("TEST", { ...ALPHAENG, close })).toContain(`TEST closed at ${price}, `);
});

const HORIZONAUTO: Facts = {
  close: 46_644,
  volume: 691_196,
  previousClose: { date: "2026-12-16", close: 46_623 },
  window: null,
  changePercent: "0.05",
  volumeRatio: null,
};

test("a stock with a day change but no volume ratio leaves out the volume", () => {
  expect(sentenceFor("HORIZONAUTO", HORIZONAUTO)).toBe("HORIZONAUTO closed at ₹466.44, up 0.05%.");
});

test("a stock with only one trading day leaves out the day change and the volume", () => {
  const facts = { ...HORIZONAUTO, previousClose: null, changePercent: null };

  expect(sentenceFor("HORIZONAUTO", facts)).toBe("HORIZONAUTO closed at ₹466.44.");
});
