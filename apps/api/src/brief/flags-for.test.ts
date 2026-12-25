import { expect, test } from "vitest";
import { flagsFor } from "./flags-for.js";
import type { ExactFacts } from "./types.js";

// No flags: unchanged at ₹100.00, on its average volume of 100, far inside its 20-day range.
const QUIET = {
  close: 10_000,
  volume: 100,
  previousClose: { date: "2026-12-16", close: 10_000 },
  window: { high: 20_000, low: 5_000, volumeSum: 2_000 },
} satisfies ExactFacts;

const LARGE = { name: "Large move", level: "Critical" };
const NOTABLE = { name: "Notable move", level: "Caution" };
const SPIKE = { name: "Volume spike", level: "Caution" };
const HIGH = { name: "New 20-day high", level: "Info" };
const LOW = { name: "New 20-day low", level: "Info" };

// From ₹100.00, one paisa is 0.01%.
test.each([
  ["4.99% up", 10_499, [NOTABLE]],
  ["exactly 5% up", 10_500, [LARGE]],
  ["5.01% up", 10_501, [LARGE]],
  ["4.99% down", 9_501, [NOTABLE]],
  ["exactly 5% down", 9_500, [LARGE]],
  ["5.01% down", 9_499, [LARGE]],
  ["1.99% up", 10_199, []],
  ["exactly 2% up", 10_200, [NOTABLE]],
  ["2.01% up", 10_201, [NOTABLE]],
  ["1.99% down", 9_801, []],
  ["exactly 2% down", 9_800, [NOTABLE]],
  ["2.01% down", 9_799, [NOTABLE]],
  ["no change", 10_000, []],
])("a move of %s", (_move, close, flags) => {
  expect(flagsFor({ ...QUIET, close })).toEqual(flags);
});

test("exactly 5% from ₹20.60 to ₹21.63 is Large, although the same sum in rupees gives 4.999999999999988%", () => {
  const window = { high: 3_000, low: 1_000, volumeSum: 2_000 };

  expect(flagsFor({ ...QUIET, close: 2_163, previousClose: { date: "2026-12-16", close: 2_060 }, window })).toEqual([LARGE]);
});

test("4.996% is Notable, although it rounds to 5.00%", () => {
  const window = { high: 200_000, low: 50_000, volumeSum: 2_000 };

  expect(flagsFor({ ...QUIET, close: 104_996, previousClose: { date: "2026-12-16", close: 100_000 }, window })).toEqual([NOTABLE]);
});

test.each([
  ["1.99 times the average", 199, 2_000, []],
  ["exactly 2.0 times the average", 200, 2_000, [SPIKE]],
  ["2.01 times the average", 201, 2_000, [SPIKE]],
  ["just below 2.0 times the average, by one share", 200, 2_001, []],
  ["just above 2.0 times the average, by one share", 200, 1_999, [SPIKE]],
])("a volume of %s", (_ratio, volume, volumeSum, flags) => {
  expect(flagsFor({ ...QUIET, volume, window: { ...QUIET.window, volumeSum } })).toEqual(flags);
});

test("an average volume of 0 gives no Volume spike", () => {
  expect(flagsFor({ ...QUIET, volume: 500, window: { ...QUIET.window, volumeSum: 0 } })).toEqual([]);
});

test.each([
  ["one paisa below the 20-day high", 10_099, []],
  ["equal to the 20-day high", 10_100, []],
  ["one paisa above the 20-day high", 10_101, [HIGH]],
  ["one paisa above the 20-day low", 9_901, []],
  ["equal to the 20-day low", 9_900, []],
  ["one paisa below the 20-day low", 9_899, [LOW]],
])("a close %s", (_position, close, flags) => {
  expect(flagsFor({ ...QUIET, close, window: { high: 10_100, low: 9_900, volumeSum: 2_000 } })).toEqual(flags);
});

test("one stock can have several flags, in the order of the flag table", () => {
  const window = { high: 10_100, low: 9_900, volumeSum: 2_000 };

  expect(flagsFor({ ...QUIET, close: 10_300, volume: 260, window })).toEqual([NOTABLE, SPIKE, HIGH]);
  expect(flagsFor({ ...QUIET, close: 9_400, volume: 300, window })).toEqual([LARGE, SPIKE, LOW]);
});

test("without a full window there are no flags, even for a large move", () => {
  expect(flagsFor({ ...QUIET, close: 11_000, window: null })).toEqual([]);
  expect(flagsFor({ ...QUIET, previousClose: null, window: null })).toEqual([]);
});
