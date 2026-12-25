import type { SourceLine, ValidRow } from "./parse-rows.js";
import type { PriceRow } from "./price-row.js";

export type Instrument = Pick<PriceRow, "symbol" | "name" | "sector">;
export type Conflict = SourceLine & { reason: string };

export function removeDuplicates(valid: ValidRow[]): { kept: ValidRow[]; duplicates: number; conflicts: Conflict[] } {
  const firstByKey = new Map<string, ValidRow>();
  const seen = new Set<string>();
  const conflicts: Conflict[] = [];
  let duplicates = 0;
  for (const current of valid) {
    const identity = JSON.stringify(current.row);
    if (seen.has(identity)) {
      duplicates += 1;
      continue;
    }
    seen.add(identity);
    const { symbol, date } = current.row;
    const key = `${date},${symbol}`;
    const first = firstByKey.get(key);
    if (first === undefined) firstByKey.set(key, current);
    else conflicts.push(conflict(current, `differs from line ${String(first.line)} for ${symbol} on ${date}`, first));
  }
  return { kept: [...firstByKey.values()], duplicates, conflicts };
}

export function collectInstruments(rows: ValidRow[]): { instruments: Instrument[]; conflicts: Conflict[] } {
  const firstBySymbol = new Map<string, ValidRow>();
  const seen = new Set<string>();
  const conflicts: Conflict[] = [];
  for (const current of rows) {
    const { symbol, name, sector } = current.row;
    const identity = JSON.stringify([symbol, name, sector]);
    if (seen.has(identity)) continue;
    seen.add(identity);
    const first = firstBySymbol.get(symbol);
    if (first === undefined) firstBySymbol.set(symbol, current);
    else conflicts.push(conflict(current, `gives ${symbol} a different name or sector from line ${String(first.line)}`, first));
  }
  const instruments = [...firstBySymbol.values()].map(({ row: { symbol, name, sector } }) => ({ symbol, name, sector }));
  return { instruments, conflicts };
}

function conflict({ line, raw }: SourceLine, problem: string, first: SourceLine): Conflict {
  return { line, raw, reason: `${problem}; line ${String(first.line)} is kept` };
}
