import { readFile } from "node:fs/promises";
import { expect, test } from "vitest";
import { readPrices } from "./read-prices.js";

const HEADER = "date,symbol,name,sector,open,high,low,close,volume";
const GOOD = "2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,855.5,845.05,852,1400000";

function read(...rows: string[]) {
  return readPrices([HEADER, ...rows].join("\n"));
}

test("a valid row becomes an instrument and a price in paise", () => {
  expect(read(GOOD)).toEqual({
    rowsRead: 1,
    instruments: [{ symbol: "CORALBANK", name: "Coral Bank Ltd", sector: "Banking" }],
    prices: [
      {
        symbol: "CORALBANK",
        date: "2026-12-10",
        open: 85000,
        high: 85550,
        low: 84505,
        close: 85200,
        volume: 1400000,
      },
    ],
    duplicates: 0,
    conflicts: [],
    rejections: [],
  });
});

const DATE = "date is missing or not a real YYYY-MM-DD date";
const TOO_MANY_DECIMALS = "2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,855,845,852.125,1400000";

test.each([
  [",CORALBANK,Coral Bank Ltd,Banking,850,855,845,852,1400000", [DATE]],
  ["2026-13-01,CORALBANK,Coral Bank Ltd,Banking,850,855,845,852,1400000", [DATE]],
  ["2026-02-29,CORALBANK,Coral Bank Ltd,Banking,850,855,845,852,1400000", [DATE]],
  ["10/12/2026,CORALBANK,Coral Bank Ltd,Banking,850,855,845,852,1400000", [DATE]],
  ["0000-12-10,CORALBANK,Coral Bank Ltd,Banking,850,855,845,852,1400000", [DATE]],
  ["2026-12-10,,Coral Bank Ltd,Banking,850,855,845,852,1400000", ["symbol is empty"]],
  ["2026-12-10,CORALBANK, ,Banking,850,855,845,852,1400000", ["name is empty"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,,850,855,845,852,1400000", ["sector is empty"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,Banking,,855,845,852,1400000", ["open is missing"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,abc,845,852,1400000", ["high is not a number"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,855,0,852,1400000", ["low is not above 0"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,855,845,-5,1400000", ["close is not above 0"]],
  [TOO_MANY_DECIMALS, ["close has more than 2 decimals"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,10000000000,845,852,1400000", ["high is too large"]],
  [`2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,${"9".repeat(400)},845,852,1400000`, ["high is too large"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,855,845,852,", ["volume is missing"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,855,845,852,1.5", ["volume is not a whole number"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,855,845,852,-1", ["volume is negative"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,855,845,852,100000000000001", ["volume is too large"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,851,845,852,1400000", ["high is below another price"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd,Banking,850,855,851,852,1400000", ["low is above another price"]],
  ["2026-12-10,CORALBANK,Coral Bank, Ltd,Banking,850,855,845,852,1400000", ["expected 9 columns, found 10"]],
  ["2026-12-10,CORALBANK,Coral Bank Ltd", ["expected 9 columns, found 3"]],
  ['2026-12-10,CORALBANK,"Coral Bank Ltd,Banking,850,855,845,852,1400000', ["quotes are broken"]],
  ["bad,CORALBANK,Coral Bank Ltd,Banking,850,855,845,,1400000", [DATE, "close is missing"]],
])("rejects %s", (raw, reasons) => {
  const result = read(GOOD, raw);

  expect(result.rejections).toEqual([{ line: 3, raw, reasons }]);
  expect(result.prices).toHaveLength(1);
});

test("rejects only the row that contains a NUL character", () => {
  const raw = GOOD.replace("Coral Bank", "Coral\0Bank");

  const result = read(raw, GOOD);

  expect(result.rejections).toEqual([{ line: 2, raw, reasons: ["contains a NUL character"] }]);
  expect(result.prices).toEqual(read(GOOD).prices);
});

test("accepts the largest price and volume, a volume of 0 and a quoted comma", () => {
  const largest = '2026-12-10,A,"A, Ltd",IT,1,9999999999.99,1,1,100000000000000';

  const result = read(largest, "2026-12-11,A,\"A, Ltd\",IT,1,1,1,1,0");

  expect(result.rejections).toEqual([]);
  expect(result.prices[0]).toMatchObject({ high: 999_999_999_999, volume: 100_000_000_000_000 });
  expect(result.instruments).toEqual([{ symbol: "A", name: "A, Ltd", sector: "IT" }]);
});

test("a byte order mark, Windows line endings and blank lines at the end are not errors", () => {
  const plain = read(GOOD);

  expect(readPrices(`\uFEFF${HEADER}\n${GOOD}`)).toEqual(plain);
  expect(readPrices(`${HEADER}\r\n${GOOD}\r\n`)).toEqual(plain);
  expect(readPrices(`${HEADER}\n${GOOD}\n\n \n`)).toEqual(plain);
});

test.each(["", HEADER.replace("close,volume", "volume,close"), GOOD])("a wrong header fails the import: %s", (header) => {
  expect(() => readPrices(`${header}\n${GOOD}`)).toThrow("Wrong header");
});

const TWIN = GOOD.replace("1400000", "");

test.each([
  ["before", [TWIN, GOOD], 2],
  ["after", [GOOD, TWIN], 3],
])("a broken row %s its valid twin never replaces it", (_position, rows, line) => {
  const result = read(...rows);

  expect(result.prices).toEqual(read(GOOD).prices);
  expect(result.rejections).toEqual([{ line, raw: TWIN, reasons: ["volume is missing"] }]);
  expect(result.duplicates).toBe(0);
});

test("identical rows count as duplicates, even when a number is written differently", () => {
  const result = read(GOOD, GOOD, GOOD.replace("852,", "852.00,"));

  expect(result).toEqual({ ...read(GOOD), rowsRead: 3, duplicates: 2 });
});

test("two valid rows that differ keep the first and report a conflict, and a repeat of either is a duplicate", () => {
  const different = GOOD.replace("852,", "853,");

  const result = read(GOOD, different, different, GOOD);

  expect(result.prices).toEqual(read(GOOD).prices);
  expect(result.duplicates).toBe(2);
  expect(result.conflicts).toEqual([
    { line: 3, raw: different, reason: "differs from line 2 for CORALBANK on 2026-12-10; line 2 is kept" },
  ]);
});

test("a symbol is upper-cased before duplicates are looked for", () => {
  const lowerCase = GOOD.replace("CORALBANK", "coralbank");
  const different = lowerCase.replace("1400000", "9");

  expect(read(lowerCase)).toEqual(read(GOOD));
  expect(read(lowerCase, GOOD)).toMatchObject({ prices: [{ symbol: "CORALBANK" }], duplicates: 1, conflicts: [] });
  expect(read(GOOD, different)).toMatchObject({ prices: [{ volume: 1_400_000 }], duplicates: 0, conflicts: [{ line: 3, raw: different }] });
});

test("spaces around a symbol are removed before duplicates are looked for", () => {
  const spaced = GOOD.replace("CORALBANK", " CORALBANK ");

  expect(read(spaced)).toEqual(read(GOOD));
  expect(read(spaced, GOOD)).toMatchObject({ prices: [{ symbol: "CORALBANK" }], duplicates: 1, conflicts: [] });
});

test("a symbol with two names keeps both prices and the first name, and reports each other name once", () => {
  const renamed = GOOD.replace("Ltd", "Limited").replace("12-10", "12-11");

  const result = read(GOOD, renamed, renamed.replace("12-11", "12-12"));

  expect(result.prices.map(({ date }) => date)).toEqual(["2026-12-10", "2026-12-11", "2026-12-12"]);
  expect(result.instruments).toEqual(read(GOOD).instruments);
  expect(result.conflicts).toEqual([
    { line: 3, raw: renamed, reason: "gives CORALBANK a different name or sector from line 2; line 2 is kept" },
  ]);
});

test("the sample file gives the counts and rejected rows from DESIGN.md", async () => {
  const csvText = await readFile(new URL("../../../../data/sample.csv", import.meta.url), "utf8");

  const { rowsRead, instruments, prices, duplicates, conflicts, rejections } = readPrices(csvText);

  expect([rowsRead, instruments.length, prices.length, duplicates, conflicts.length]).toEqual([445, 8, 441, 1, 0]);
  expect(rejections).toEqual([
    {
      line: 145,
      raw: "2026-12-11,BHARATCHEM,Bharat Chemicals Ltd,Chemicals,600.1,604,596.2,601.5,",
      reasons: ["volume is missing"],
    },
    { line: 322, raw: "2026-13-01,CORALBANK,Coral Bank Ltd,Banking,850,855,845,852,1400000", reasons: [DATE] },
    {
      line: 395,
      raw: "2026-12-04,EVERGREENFMCG,Evergreen FMCG Ltd,FMCG,2100,2090,2110,-5,90000",
      reasons: ["close is not above 0"],
    },
  ]);
  expect(prices).toContainEqual(expect.objectContaining({ symbol: "BHARATCHEM", date: "2026-12-11", close: 68439 }));
  expect(prices).toContainEqual(expect.objectContaining({ symbol: "EVERGREENFMCG", date: "2026-12-04", close: 188393 }));
});
