import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { createDatabase } from "../database.js";
import { clearDatabase } from "../test/clear-database.js";
import { TEST_DATABASE_URL } from "../test/test-database-url.js";

const HEADER = "date,symbol,name,sector,open,high,low,close,volume";
const GOOD = "2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,855.5,845.05,852,1400000";
const NEXT_DAY = GOOD.replace("12-10", "12-11");
const SAMPLE = fileURLToPath(new URL("../../../../data/sample.csv", import.meta.url));
const COMMAND = fileURLToPath(new URL("./main.ts", import.meta.url));

const database = createDatabase(TEST_DATABASE_URL);
let folder: string;

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), "import-test-"));
});

beforeEach(async () => {
  await clearDatabase(database);
});

afterAll(async () => {
  await database.$disconnect();
  await rm(folder, { recursive: true });
});

function runImport(path: string, timeZone = "UTC") {
  const env = { ...process.env, DATABASE_URL: TEST_DATABASE_URL, TZ: timeZone };
  return spawnSync(process.execPath, ["--import", "tsx", COMMAND, path], { env, encoding: "utf8" });
}

async function importRows(...rows: string[]) {
  const path = join(folder, "prices.csv");
  await writeFile(path, [HEADER, ...rows].join("\n"));
  return runImport(path);
}

async function storedRows() {
  return {
    instruments: await database.instrument.findMany({ orderBy: { symbol: "asc" } }),
    prices: await database.dailyPrice.findMany({ orderBy: [{ symbol: "asc" }, { tradeDate: "asc" }] }),
  };
}

test("the sample file is stored, and a second run in another time zone changes nothing", async () => {
  const first = runImport(SAMPLE, "America/Los_Angeles");
  const afterFirst = await storedRows();
  const second = runImport(SAMPLE, "Asia/Kolkata");

  expect(first).toMatchObject({ status: 0, stderr: "" });
  expect(first.stdout).toContain("Rows read:   445\nPrices:      441 inserted, 0 updated, 0 unchanged\n");
  expect(first.stdout).toContain("Duplicates:  1\nConflicts:   0\nRejected:    3\n");
  expect(first.stdout).toContain("line 145: volume is missing\n    2026-12-11,BHARATCHEM,");
  expect(afterFirst.prices).toHaveLength(441);
  expect(second.stdout).toContain("Prices:      0 inserted, 0 updated, 441 unchanged\nInstruments: 0 inserted, 0 updated, 8 unchanged\n");
  expect(await storedRows()).toEqual(afterFirst);
});

test("stores exact prices on the exact date, once for a duplicate and first for a conflict", async () => {
  const result = await importRows(GOOD, GOOD, GOOD.replace("852,", "853,"));

  const { prices } = await storedRows();
  expect(prices.map((price) => ({ ...price, high: price.high.toFixed(2), low: price.low.toFixed(2) }))).toMatchObject([
    { symbol: "CORALBANK", tradeDate: new Date("2026-12-10"), high: "855.50", low: "845.05", volume: 1400000n },
  ]);
  expect(prices[0]?.close.toFixed(2)).toBe("852.00");
  expect(result.stdout).toContain("Duplicates:  1\nConflicts:   1\n  line 4: differs from line 2");
});

test.each([
  ["before", (broken: string) => [broken, GOOD]],
  ["after", (broken: string) => [GOOD, broken]],
])("a broken row %s its valid twin is rejected and the valid one is stored", async (_position, order) => {
  const result = await importRows(...order(GOOD.replace("852,", "-5,")));

  expect(result.status).toBe(0);
  expect(result.stdout).toContain("close is not above 0");
  expect((await storedRows()).prices.map(({ close }) => close.toFixed(2))).toEqual(["852.00"]);
});

test("a file with more values than Postgres allows parameters is stored", async () => {
  const day = (index: number) => new Date(Date.UTC(1990, 0, 1 + index)).toISOString().slice(0, 10);

  const result = await importRows(...Array.from({ length: 10_000 }, (_, index) => GOOD.replace("2026-12-10", day(index))));

  expect(result.stdout).toContain("Prices:      10000 inserted");
  expect(await database.dailyPrice.count()).toBe(10_000);
});

test("a later file corrects changed prices and names, and leaves the rest alone", async () => {
  await importRows(GOOD, NEXT_DAY);

  const renamed = (row: string) => row.replace("Ltd", "Limited");
  const result = await importRows(renamed(GOOD).replace("852,", "853,"), renamed(NEXT_DAY), renamed(GOOD).replace("12-10", "12-12"));

  const { instruments, prices } = await storedRows();
  expect(result.stdout).toContain("Prices:      1 inserted, 1 updated, 1 unchanged\nInstruments: 0 inserted, 1 updated, 0 unchanged");
  expect(instruments).toEqual([{ symbol: "CORALBANK", name: "Coral Bank Limited", sector: "Banking" }]);
  expect(prices.map(({ close }) => close.toFixed(2))).toEqual(["853.00", "852.00", "852.00"]);
});

test("an import that fails while writing leaves the database as it was", async () => {
  await importRows(GOOD);
  const before = await storedRows();
  // Makes Postgres itself refuse the price rows, after the instruments were written.
  await database.$executeRaw`ALTER TABLE daily_prices ADD CONSTRAINT refuse_for_test CHECK (close <> 777)`;
  try {
    const result = await importRows(GOOD.replace("Ltd", "Limited"), NEXT_DAY, "2026-12-10,NEWCO,New Co,IT,777,777,777,777,1");

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("refuse_for_test");
    expect(await storedRows()).toEqual(before);
  } finally {
    await database.$executeRaw`ALTER TABLE daily_prices DROP CONSTRAINT refuse_for_test`;
  }
});

test("a wrong header or a missing file fails the import", async () => {
  const path = join(folder, "wrong.csv");
  await writeFile(path, GOOD);

  const wrongHeader = runImport(path);
  const missingFile = runImport(join(folder, "missing.csv"));

  expect([wrongHeader.status, missingFile.status]).toEqual([1, 1]);
  expect(wrongHeader.stderr).toContain("Wrong header");
  expect(missingFile.stderr).toContain("no such file");
});
