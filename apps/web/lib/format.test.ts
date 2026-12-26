import { expect, test } from "vitest";
import { formatChange, formatDate, formatDayAndMonth, formatPrice } from "./format";

test.each([
  [5, "₹0.05"],
  [141_271, "₹1,412.71"],
  [182_750, "₹1,827.50"],
  [1_234_567_890, "₹1,23,45,678.90"],
  [999_999_999_999, "₹9,99,99,99,999.99"],
])("%i paise is %s", (paise, price) => {
  expect(formatPrice(paise)).toBe(price);
});

test.each([
  ["3.20", "+3.20%"],
  ["-6.40", "−6.40%"],
  ["0.00", "0.00%"],
])("a change of %s is shown as %s", (change, shown) => {
  expect(formatChange(change)).toBe(shown);
});

test("dates are written out, whatever the time zone", () => {
  expect(formatDate("2026-12-17")).toBe("17 Dec 2026");
  expect(formatDayAndMonth("2026-12-03")).toBe("3 Dec");
});
