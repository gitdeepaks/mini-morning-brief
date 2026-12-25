import type { Facts, StockHistory } from "./types.js";

// Null when the stock has no row on the brief date.
export function calculateFacts(stock: StockHistory, briefDate: string): Facts | null {
  throw new Error("not implemented");
}
