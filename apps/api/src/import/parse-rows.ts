import { parse } from "csv-parse/sync";
import { COLUMNS, priceRowSchema, type PriceRow } from "./price-row.js";

export type SourceLine = { line: number; raw: string };
export type ValidRow = SourceLine & { row: PriceRow };
export type Rejection = SourceLine & { reasons: string[] };

const HEADER = COLUMNS.join(",");

export function parseRows(csvText: string): { rowsRead: number; valid: ValidRow[]; rejections: Rejection[] } {
  const [header, ...rawRows] = splitLines(csvText);
  if (header !== HEADER) throw new Error(`Wrong header. Expected: ${HEADER}`);

  const valid: ValidRow[] = [];
  const rejections: Rejection[] = [];
  for (const [index, raw] of rawRows.entries()) {
    const source = { line: index + 2, raw };
    const result = parseRow(raw);
    if ("row" in result) valid.push({ ...source, row: result.row });
    else rejections.push({ ...source, reasons: result.reasons });
  }
  return { rowsRead: rawRows.length, valid, rejections };
}

function splitLines(csvText: string): string[] {
  const lines = csvText.replace(/^\uFEFF/, "").split(/\r?\n/);
  return lines.slice(0, lines.findLastIndex((line) => line.trim() !== "") + 1);
}

function parseRow(raw: string): { row: PriceRow } | { reasons: string[] } {
  if (raw.includes("\0")) return { reasons: ["contains a NUL character"] };
  const fields = splitFields(raw);
  if (fields === undefined) return { reasons: ["quotes are broken"] };
  if (fields.length !== COLUMNS.length) {
    return { reasons: [`expected ${String(COLUMNS.length)} columns, found ${String(fields.length)}`] };
  }
  const result = priceRowSchema.safeParse(Object.fromEntries(COLUMNS.map((column, i) => [column, fields[i]])));
  if (result.success) return { row: result.data };
  return { reasons: result.error.issues.map(({ path, message }) => `${path.join(".")} ${message}`) };
}

// One line at a time, so a broken quote rejects its own row and not the rest of the file.
function splitFields(raw: string): string[] | undefined {
  try {
    const [fields = []] = parse(raw, { record_delimiter: "\n" });
    return fields;
  } catch {
    return undefined;
  }
}
