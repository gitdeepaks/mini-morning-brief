import { collectInstruments, removeDuplicates, type Conflict, type Instrument } from "./duplicates.js";
import { parseRows, type Rejection } from "./parse-rows.js";
import type { PriceRow } from "./price-row.js";

export type Price = Omit<PriceRow, "name" | "sector">;

export type PriceFile = {
  rowsRead: number;
  instruments: Instrument[];
  prices: Price[];
  duplicates: number;
  conflicts: Conflict[];
  rejections: Rejection[];
};

export function readPrices(csvText: string): PriceFile {
  const { rowsRead, valid, rejections } = parseRows(csvText);
  const { kept, duplicates, conflicts } = removeDuplicates(valid);
  const { instruments, conflicts: instrumentConflicts } = collectInstruments(kept);
  return {
    rowsRead,
    instruments,
    prices: kept.map(({ row }) => toPrice(row)),
    duplicates,
    conflicts: [...conflicts, ...instrumentConflicts],
    rejections,
  };
}

function toPrice({ symbol, date, open, high, low, close, volume }: PriceRow): Price {
  return { symbol, date, open, high, low, close, volume };
}
