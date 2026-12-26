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
