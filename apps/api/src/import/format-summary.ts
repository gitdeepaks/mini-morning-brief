import type { PriceFile } from "./read-prices.js";
import type { StoreResult } from "./store-prices.js";

export function formatSummary(file: PriceFile, stored: StoreResult): string {
  return [
    `Rows read:   ${String(file.rowsRead)}`,
    `Prices:      ${formatChanges(stored.prices)}`,
    `Instruments: ${formatChanges(stored.instruments)}`,
    `Duplicates:  ${String(file.duplicates)}`,
    `Conflicts:   ${String(file.conflicts.length)}`,
    ...file.conflicts.map(({ line, reason, raw }) => formatLine(line, reason, raw)),
    `Rejected:    ${String(file.rejections.length)}`,
    ...file.rejections.map(({ line, reasons, raw }) => formatLine(line, reasons.join("; "), raw)),
    "",
  ].join("\n");
}

function formatChanges({ inserted, updated, unchanged }: Record<"inserted" | "updated" | "unchanged", unknown[]>): string {
  return `${String(inserted.length)} inserted, ${String(updated.length)} updated, ${String(unchanged.length)} unchanged`;
}

function formatLine(line: number, reason: string, raw: string): string {
  return `  line ${String(line)}: ${reason}\n    ${raw}`;
}
