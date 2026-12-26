import { z } from "zod";

const MAX_PRICE_IN_PAISE = 999_999_999_999;
const MAX_VOLUME = 100_000_000_000_000;
const NOT_A_DATE = "is missing or not a real YYYY-MM-DD date";

const requiredText = z.string().refine((value) => value.trim() !== "", { error: "is empty" });

// ISO dates allow the year 0000, but the calendar and Postgres have no such year.
const date = z.iso
  .date({ error: NOT_A_DATE, abort: true })
  .refine((value) => !value.startsWith("0000"), { error: NOT_A_DATE });

const price = z
  .string()
  .min(1, { error: "is missing", abort: true })
  .regex(/^-?\d+(\.\d+)?$/, { error: "is not a number", abort: true })
  .regex(/^-?\d+(\.\d{1,2})?$/, { error: "has more than 2 decimals", abort: true })
  .transform(toPaise)
  .pipe(z.number({ error: "is too large" }).positive({ error: "is not above 0", abort: true }).max(MAX_PRICE_IN_PAISE, { error: "is too large", abort: true }));

const volume = z
  .string()
  .min(1, { error: "is missing", abort: true })
  .regex(/^-?\d+$/, { error: "is not a whole number", abort: true })
  .transform(Number)
  .pipe(z.number({ error: "is too large" }).min(0, { error: "is negative", abort: true }).max(MAX_VOLUME, { error: "is too large", abort: true }));

const columnsSchema = z.object({
  date,
  // The watchlist trims and upper-cases symbols too, so a stock stored any other way could never be added.
  symbol: requiredText.trim().toUpperCase(),
  name: requiredText,
  sector: requiredText,
  open: price,
  high: price,
  low: price,
  close: price,
  volume,
});

export const COLUMNS = columnsSchema.keyof().options;

export const priceRowSchema = columnsSchema
  .refine(({ open, high, low, close }) => high >= Math.max(open, low, close), {
    path: ["high"],
    error: "is below another price",
  })
  .refine(({ open, high, low, close }) => low <= Math.min(open, high, close), {
    path: ["low"],
    error: "is above another price",
  });

export type PriceRow = z.infer<typeof priceRowSchema>;

function toPaise(price: string): number {
  const [rupees = "", decimals = ""] = price.split(".");
  return Number(rupees + decimals.padEnd(2, "0"));
}
