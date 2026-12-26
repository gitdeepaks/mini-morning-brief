import type { Card, ExactFacts, Flag } from "./types.js";

const LEVEL_RANK = { Critical: 3, Caution: 2, Info: 1 } satisfies Record<Flag["level"], number>;

// For Array.sort: negative when a comes before b.
export function compareCards(a: Card, b: Card): number {
  if (a.status === "noPriceData" || b.status === "noPriceData") {
    return Number(a.status === "noPriceData") - Number(b.status === "noPriceData") || compareSymbols(a, b);
  }
  return highestLevel(b.flags) - highestLevel(a.flags) || compareMoves(a.facts, b.facts) || compareSymbols(a, b);
}

function highestLevel(flags: Flag[]): number {
  return Math.max(0, ...flags.map(({ level }) => LEVEL_RANK[level]));
}

// Larger day change first, ignoring its sign. A stock without a previous close comes last.
function compareMoves(a: ExactFacts, b: ExactFacts): number {
  if (a.previousClose === null || b.previousClose === null) {
    return Number(a.previousClose === null) - Number(b.previousClose === null);
  }
  // BigInt, because two prices near the import limit multiply to more than a number holds exactly.
  const moveA = BigInt(Math.abs(a.close - a.previousClose.close)) * BigInt(b.previousClose.close);
  const moveB = BigInt(Math.abs(b.close - b.previousClose.close)) * BigInt(a.previousClose.close);
  if (moveA === moveB) return 0;
  return moveA > moveB ? -1 : 1;
}

// Not localeCompare, whose order depends on the machine's language.
function compareSymbols(a: Card, b: Card): number {
  if (a.symbol === b.symbol) return 0;
  return a.symbol < b.symbol ? -1 : 1;
}
