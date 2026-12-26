import { z } from "zod";

export const healthResponseSchema = z.object({ status: z.literal("ok") });

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.enum([
      "BAD_REQUEST",
      "UNKNOWN_SYMBOL",
      "ALREADY_ON_WATCHLIST",
      "NOT_ON_WATCHLIST",
      "NO_DATA_FOR_DATE",
      "NOT_FOUND",
      "DATABASE_UNAVAILABLE",
      "INTERNAL_ERROR",
    ]),
    message: z.string(),
  }),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
export type ErrorCode = ErrorResponse["error"]["code"];

export const symbolSchema = z
  .string({ error: "Symbol must be text." })
  .trim()
  .min(1, { error: "Symbol is empty." })
  .refine((symbol) => !symbol.includes("\0"), { error: "Symbol contains a NUL character." })
  .toUpperCase();

export const addToWatchlistRequestSchema = z.object(
  { symbol: symbolSchema },
  { error: 'Expected a JSON body like { "symbol": "ALPHAENG" }.' },
);

export const instrumentSchema = z.object({ symbol: z.string(), name: z.string(), sector: z.string() });

export type InstrumentResponse = z.infer<typeof instrumentSchema>;

// The answer of both GET /instruments and GET /watchlist.
export const instrumentListSchema = z.array(instrumentSchema);

export const briefQuerySchema = z.object({
  date: z.iso
    .date({ error: "Date must be a real date written as YYYY-MM-DD." })
    // ISO dates allow the year 0000, but the calendar and Postgres have no such year.
    .refine((date) => !date.startsWith("0000"), { error: "Date must be a real date written as YYYY-MM-DD." })
    .optional(),
});

const flagSchema = z.object({
  name: z.enum(["Large move", "Notable move", "Volume spike", "New 20-day high", "New 20-day low"]),
  level: z.enum(["Critical", "Caution", "Info"]),
});

// Prices are whole paise. A fact is null when the stock doesn't have it.
export const cardSchema = z.object({
  status: z.enum(["complete", "notEnoughHistory", "noPriceData"]),
  symbol: z.string(),
  close: z.int().nullable(),
  previousClose: z.int().nullable(),
  previousCloseDate: z.iso.date().nullable(),
  // Rounded for display, such as "-6.40" and "2.6".
  changePercent: z.string().nullable(),
  volumeRatio: z.string().nullable(),
  twentyDayHigh: z.int().nullable(),
  twentyDayLow: z.int().nullable(),
  flags: z.array(flagSchema),
  sentence: z.string().nullable(),
  // How many days there are, when that is not enough history.
  tradingDays: z.int().nullable(),
});

export type CardResponse = z.infer<typeof cardSchema>;

export const briefResponseSchema = z.object({ date: z.iso.date(), cards: z.array(cardSchema) });

export type BriefResponse = z.infer<typeof briefResponseSchema>;
