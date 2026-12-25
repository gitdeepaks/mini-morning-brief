import { afterAll, expect, test } from "vitest";
import { createDatabase } from "./database.js";
import { TEST_DATABASE_URL } from "./test/test-database-url.js";

const database = createDatabase(TEST_DATABASE_URL);

afterAll(() => database.$disconnect());

// One statement, so when Postgres refuses the price it stores no instrument either.
function insertPrice(open: number, high: number, low: number, close: number, volume: number) {
  return database.$executeRaw`
    WITH instrument AS (INSERT INTO instruments VALUES ('CHECKTEST', 'Check Test', 'IT'))
    INSERT INTO daily_prices VALUES ('CHECKTEST', '2026-12-10', ${open}, ${high}, ${low}, ${close}, ${volume})`;
}

test.each([
  ["a price of 0", "daily_prices_prices_above_zero", [100, 110, 0, 105, 1]],
  ["a negative volume", "daily_prices_volume_not_negative", [100, 110, 90, 105, -1]],
  ["a high below the open", "daily_prices_high_is_highest", [100, 99, 90, 95, 1]],
  ["a low above the open", "daily_prices_low_is_lowest", [100, 110, 101, 105, 1]],
] as const)("Postgres itself refuses %s", async (_case, constraint, [open, high, low, close, volume]) => {
  await expect(insertPrice(open, high, low, close, volume)).rejects.toThrow(constraint);
});
