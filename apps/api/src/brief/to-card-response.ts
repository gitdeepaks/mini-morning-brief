import type { CardResponse } from "@mini-morning-brief/contracts";
import type { Card } from "./types.js";

// The same fields on every card, with null for what the stock doesn't have.
export function toCardResponse(card: Card): CardResponse {
  const { status, symbol } = card;
  const hasPrice = card.status !== "noPriceData";
  const facts = hasPrice ? card.facts : null;
  return {
    status,
    symbol,
    close: facts?.close ?? null,
    previousClose: facts?.previousClose?.close ?? null,
    previousCloseDate: facts?.previousClose?.date ?? null,
    changePercent: facts?.changePercent ?? null,
    volumeRatio: facts?.volumeRatio ?? null,
    twentyDayHigh: facts?.window?.high ?? null,
    twentyDayLow: facts?.window?.low ?? null,
    flags: hasPrice ? card.flags : [],
    sentence: hasPrice ? card.sentence : null,
    tradingDays: card.status === "notEnoughHistory" ? card.tradingDays : null,
  };
}
