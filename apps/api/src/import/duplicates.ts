import type { SourceLine, ValidRow } from "./parse-rows.js";
import { COLUMNS, type PriceRow } from "./price-row.js";

export type Instrument = Pick<PriceRow, "symbol" | "name" | "sector">;
export type Conflict = SourceLine & { reason: string };

export function removeDuplicates(valid: ValidRow[]): { kept: ValidRow[]; duplicates: number; conflicts: Conflict[] } {
  const firstByKey = new Map<string, ValidRow>();
  const conflicts: Conflict[] = [];
  let duplicates = 0;
  for (const current of valid) {
    const { symbol, date } = current.row;
    const key = `${date},${symbol}`;
    const first = firstByKey.get(key);
    if (first === undefined) firstByKey.set(key, current);
    else if (isSameRow(first.row, current.row)) duplicates += 1;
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

function isSameRow(a: PriceRow, b: PriceRow): boolean {
  return COLUMNS.every((column) => a[column] === b[column]);
}

function conflict({ line, raw }: SourceLine, problem: string, first: SourceLine): Conflict {
  return { line, raw, reason: `${problem}; line ${String(first.line)} is kept` };
}
