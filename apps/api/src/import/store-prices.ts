import { isDeepStrictEqual } from "node:util";
import type { Prisma, PrismaClient } from "../generated/prisma/client.js";
import type { Instrument } from "./duplicates.js";
import type { Price } from "./read-prices.js";

// Prisma's default of 5 seconds is too short for a large file or a slow connection.
const TRANSACTION_TIMEOUT_MS = 60_000;

export type Changes<Row> = { inserted: Row[]; updated: Row[]; unchanged: Row[] };
export type StoreResult = { instruments: Changes<Instrument>; prices: Changes<Price> };

export async function storePrices(
  database: PrismaClient,
  file: { instruments: Instrument[]; prices: Price[] },
): Promise<StoreResult> {
  return database.$transaction(async (transaction) => {
    const instruments = compare(file.instruments, await readStoredInstruments(transaction, file.instruments), ({ symbol }) => symbol);
    const prices = compare(file.prices, await readStoredPrices(transaction, file), ({ symbol, date }) => `${date},${symbol}`);
    await writeInstruments(transaction, [...instruments.inserted, ...instruments.updated]);
    await writePrices(transaction, [...prices.inserted, ...prices.updated]);
    return { instruments, prices };
  }, { timeout: TRANSACTION_TIMEOUT_MS });
}

function compare<Row>(incoming: Row[], stored: Row[], keyOf: (row: Row) => string): Changes<Row> {
  const storedByKey = new Map(stored.map((row) => [keyOf(row), row]));
  const changes: Changes<Row> = { inserted: [], updated: [], unchanged: [] };
  for (const row of incoming) {
    const existing = storedByKey.get(keyOf(row));
    if (existing === undefined) changes.inserted.push(row);
    else if (isDeepStrictEqual(existing, row)) changes.unchanged.push(row);
    else changes.updated.push(row);
  }
  return changes;
}

function readStoredInstruments(transaction: Prisma.TransactionClient, instruments: Instrument[]): Promise<Instrument[]> {
  return transaction.instrument.findMany({ where: { symbol: { in: instruments.map(({ symbol }) => symbol) } } });
}

async function readStoredPrices(
  transaction: Prisma.TransactionClient,
  { instruments, prices }: { instruments: Instrument[]; prices: Price[] },
): Promise<Price[]> {
  const dates = prices.map(({ date }) => date).sort();
  const [firstDate, lastDate] = [dates.at(0), dates.at(-1)];
  if (firstDate === undefined || lastDate === undefined) return [];
  const stored = await transaction.dailyPrice.findMany({
    where: {
      symbol: { in: instruments.map(({ symbol }) => symbol) },
      tradeDate: { gte: new Date(firstDate), lte: new Date(lastDate) },
    },
  });
  return stored.map(({ symbol, tradeDate, open, high, low, close, volume }) => ({
    symbol,
    date: tradeDate.toISOString().slice(0, 10),
    open: toPaise(open),
    high: toPaise(high),
    low: toPaise(low),
    close: toPaise(close),
    volume: Number(volume),
  }));
}

function toPaise(rupees: Prisma.Decimal): number {
  return rupees.times(100).toNumber();
}

// Rows travel as one JSON parameter, because Postgres allows only 65,535 parameters in a query.
async function writeInstruments(transaction: Prisma.TransactionClient, rows: Instrument[]): Promise<void> {
  if (rows.length === 0) return;
  await transaction.$executeRaw`
    INSERT INTO instruments (symbol, name, sector)
    SELECT symbol, name, sector
    FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS row (symbol text, name text, sector text)
    ON CONFLICT (symbol) DO UPDATE SET name = EXCLUDED.name, sector = EXCLUDED.sector`;
}

async function writePrices(transaction: Prisma.TransactionClient, rows: Price[]): Promise<void> {
  if (rows.length === 0) return;
  await transaction.$executeRaw`
    INSERT INTO daily_prices (symbol, trade_date, open, high, low, close, volume)
    SELECT symbol, date, open / 100, high / 100, low / 100, close / 100, volume
    FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
      AS row (symbol text, date date, open numeric, high numeric, low numeric, close numeric, volume bigint)
    ON CONFLICT (symbol, trade_date) DO UPDATE SET
      open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low, close = EXCLUDED.close, volume = EXCLUDED.volume`;
}
