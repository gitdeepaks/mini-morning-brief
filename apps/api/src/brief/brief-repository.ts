import { toIsoDate, toPaise } from "../database.js";
import type { Prisma, PrismaClient } from "../generated/prisma/client.js";
import type { StockHistory } from "./types.js";

type HistoryRow = { symbol: string } & (
  | { trade_date: Date; close: Prisma.Decimal; volume: bigint }
  // A stock on the watchlist without any prices up to the date.
  | { trade_date: null; close: null; volume: null }
);

// The date itself when any stock has a price on it, or the latest one when no date is given.
export async function findDateWithData(database: PrismaClient, date: string | undefined): Promise<string | null> {
  const price = await database.dailyPrice.findFirst({
    ...(date === undefined ? {} : { where: { tradeDate: new Date(date) } }),
    orderBy: { tradeDate: "desc" },
    select: { tradeDate: true },
  });
  return price === null ? null : toIsoDate(price.tradeDate);
}

// At most 21 days per stock: the brief date and the 20 before it.
export async function findWatchlistHistories(database: PrismaClient, briefDate: string): Promise<StockHistory[]> {
  const rows = await database.$queryRaw<HistoryRow[]>`
    SELECT w.symbol, p.trade_date, p.close, p.volume
    FROM watchlist_items w
    LEFT JOIN LATERAL (
      SELECT trade_date, close, volume
      FROM daily_prices
      WHERE symbol = w.symbol AND trade_date <= ${briefDate}::date
      ORDER BY trade_date DESC
      LIMIT 21
    ) p ON true
    ORDER BY w.symbol, p.trade_date DESC`;
  return groupBySymbol(rows);
}

function groupBySymbol(rows: HistoryRow[]): StockHistory[] {
  const histories = new Map<string, StockHistory>();
  for (const row of rows) {
    const history = histories.get(row.symbol) ?? { symbol: row.symbol, days: [] };
    histories.set(row.symbol, history);
    if (row.trade_date === null) continue;
    history.days.push({ date: toIsoDate(row.trade_date), close: toPaise(row.close), volume: Number(row.volume) });
  }
  return [...histories.values()];
}
