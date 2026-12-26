import { readFileSync } from "node:fs";
import type { StockHistory, TradingDay } from "../brief/types.js";
import { readPrices } from "../import/read-prices.js";

export const BRIEF_DATE = "2026-12-17";

// Days in a row, newest first, ending on the brief date: close ₹100.00 and volume 100 each.
export function plainDays(count: number): TradingDay[] {
  return Array.from({ length: count }, (_, index) => ({
    date: new Date(Date.UTC(2026, 11, 17 - index)).toISOString().slice(0, 10),
    close: 10_000,
    volume: 100,
  }));
}

// Plain days, with the newest ones replaced by the given values.
export function stockWith(count: number, newest: Partial<TradingDay>[], symbol = "TEST"): StockHistory {
  return { symbol, days: plainDays(count).map((day, index) => ({ ...day, ...newest[index] })) };
}

export function sampleStocks(briefDate: string): StockHistory[] {
  const csvText = readFileSync(new URL("../../../../data/sample.csv", import.meta.url), "utf8");
  const { instruments, prices } = readPrices(csvText);
  return instruments.map(({ symbol }) => ({
    symbol,
    days: prices
      .filter((price) => price.symbol === symbol && price.date <= briefDate)
      .map(({ date, close, volume }) => ({ date, close, volume }))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 21),
  }));
}
