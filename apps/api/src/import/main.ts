import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import { createDatabase } from "../database.js";
import { formatSummary } from "./format-summary.js";
import { readPrices } from "./read-prices.js";
import { storePrices } from "./store-prices.js";

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // Set by npm: the folder the command was typed in, which a relative path starts from.
  INIT_CWD: z.string().default(process.cwd()),
});

const argumentsSchema = z.tuple([z.string()], { error: "Usage: npm run import -- <file.csv>" });

async function main(): Promise<void> {
  const [path] = argumentsSchema.parse(process.argv.slice(2));
  const { DATABASE_URL, INIT_CWD } = envSchema.parse(process.env);
  const file = readPrices(await readFile(resolve(INIT_CWD, path), "utf8"));
  const database = createDatabase(DATABASE_URL);
  try {
    process.stdout.write(formatSummary(file, await storePrices(database, file)));
  } finally {
    await database.$disconnect();
  }
}

try {
  await main();
} catch (error) {
  console.error("Import failed.", error);
  process.exitCode = 1;
}
