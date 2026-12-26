import { calculateFacts } from "./calculate-facts.js";
import { compareCards } from "./compare-cards.js";
import { flagsFor } from "./flags-for.js";
import { sentenceFor } from "./sentence-for.js";
import type { Brief, Card, StockHistory } from "./types.js";

export function buildBrief(stocks: StockHistory[], briefDate: string): Brief {
  return { date: briefDate, cards: stocks.map((stock) => buildCard(stock, briefDate)).sort(compareCards) };
}

function buildCard(stock: StockHistory, briefDate: string): Card {
  const { symbol } = stock;
  const facts = calculateFacts(stock, briefDate);
  if (facts === null) return { status: "noPriceData", symbol };
  const sentence = sentenceFor(symbol, facts);
  if (facts.window === null) {
    return { status: "notEnoughHistory", symbol, facts, flags: [], sentence, tradingDays: stock.days.length };
  }
  return { status: "complete", symbol, facts, flags: flagsFor(facts), sentence };
}
