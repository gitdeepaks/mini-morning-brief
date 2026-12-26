# Mini Morning Brief: design

A user keeps a watchlist of stocks. For a given date, the app shows one fact-only card per stock: numbers, flags and one plain sentence. It never says buy, sell or hold, gives a target, or predicts a price.

There is one user and no login. No AI model is used anywhere in the app.

## 1. System

```
CSV file ──> import job ──> PostgreSQL ──> brief engine ──> Express API ──> Next.js web app
             validate,       constraints     pure functions    JSON             server-rendered
             dedupe, upsert  as a backstop   no I/O                             cards
```

| Part | Where | Job |
|---|---|---|
| Import job | `apps/api/src/import/` | Read the CSV, reject bad rows with a reason, upsert the rest |
| Brief engine | `apps/api/src/brief/`, starting at `build-brief.ts` | Facts, flags, ordering and the sentence. Pure functions: no database, no clock, no network. The brief's route, service and database query are in the same folder, in the `brief-*.ts` files |
| API | `apps/api/src/` | Routes, input validation, error responses, database queries |
| Web app | `apps/web/` | Watchlist page and brief page |
| Shared contracts | `packages/contracts/` | Zod schemas for API requests and responses, used by both apps |

The browser talks only to Next.js. Next.js calls the API from the server (Server Components to read, Server Actions to change the watchlist), so the API needs no CORS setup, pages arrive with their data, and the API address is configured in one place. This is for simplicity, not security: the API is public and has no login, and CORS would not stop a caller that isn't a browser.

### Where it runs

| | Local | Live |
|---|---|---|
| Web app and API | Docker Compose, one container each | Two Vercel projects, one per app. A merge to `main` deploys both |
| Database | Postgres 17 in Docker | Postgres 18 on Neon, in the same region as the API (US East) |
| Migrations and sample import | Run on every `docker compose up` | Run by hand, over Neon's direct address. A deploy doesn't run them, so a new migration must be applied before the code that needs it |

The live API connects through Neon's connection pooler, because Vercel can run several copies of it at once. Neon suspends the database after 5 idle minutes and wakes it on the next request.

## 2. Stack and why

| Choice | Reason | What we give up |
|---|---|---|
| TypeScript everywhere, strict mode, Node.js runtime | One language across import, API and web. The assignment prefers Python for the import but accepts Node.js | The Python preference |
| Express | Accepted by the assignment, small, easy to explain and to change live | NestJS is preferred there; its modules and decorators add structure this size of app doesn't need |
| PostgreSQL with Prisma 7 (not the newer 8) and `@prisma/adapter-pg` | Migrations, typed queries, same adapter for local Docker and hosted Postgres. I already run 7 in production, so I can explain it and change it live | Some raw SQL for the brief query, the bulk upsert and the check constraints |
| Next.js App Router | Server rendering | |
| npm workspaces | One install for both apps and the shared contracts, with no extra tool | |
| Vitest | Fast, works with TypeScript directly | |
| Vercel and Neon for the live version | Nobody has to look after a server, and both have a free plan | The first request after idle time is slower, and migrations are run by hand |
| Docker Compose | One command starts the database, migrations, sample import, API and web app. A reviewer needs only Docker | The live version is hosted separately. The image is about 1 GB, because the migrations need the Prisma CLI |

## 3. Data model

```
instruments      symbol (PK), name, sector
daily_prices     symbol (FK), trade_date DATE, open, high, low, close NUMERIC(12,2), volume BIGINT
                 PRIMARY KEY (symbol, trade_date)
watchlist_items  symbol (PK, FK), added_at
```

- The primary key on `(symbol, trade_date)` is what makes a duplicate impossible, even if the import code has a bug.
- Check constraints on `daily_prices`, added in the migration as SQL: all prices above 0, volume 0 or more, `high` at least `open`, `close` and `low`, and `low` at most `open` and `close`.
- Prices are stored as exact decimals, never floats.
- Dates are plain `YYYY-MM-DD` strings in application code. They are converted only at the database boundary, in UTC, so no timezone can move a date.

## 4. Import rules

Order matters: **validate every row first, then remove duplicates, then write.** The file has a broken row and a valid row for the same stock and date, so writing first and letting the last row win would replace good data with bad.

1. Check the header, then parse each row with a Zod schema. The header must be exactly `date,symbol,name,sector,open,high,low,close,volume`; anything else fails the whole import, because it is probably the wrong file. A byte order mark, Windows line endings and blank lines at the end are not errors.
2. Reject a row, with its line number and a reason, when:
   - the date is missing or not a real `YYYY-MM-DD` date
   - symbol, name or sector is empty
   - a price is missing, not a number, or not above 0
   - a price has more than 2 decimals, because Postgres would round it silently
   - a price is above 9,999,999,999.99, the most `NUMERIC(12,2)` holds, because one such row would fail the whole import
   - volume is missing, not a whole number, or negative
   - volume is above 100,000,000,000,000: the Volume spike rule computes up to 40 × the largest volume, and this keeps that below `Number.MAX_SAFE_INTEGER`. The displayed volume ratio computes 200 × the volume, which can go above it but stays exact, because every multiple of 200 is a multiple of 8 and those are exact up to 8 × that limit
   - high or low doesn't contain the other prices
   - its quotes are broken, or it doesn't have exactly 9 columns, because finding the wrong quote or comma would be a guess
   - it contains a NUL character, because Postgres can't store one and it would fail the whole import
3. Never repair or guess a value. A skipped row is visible in the log; a guessed one is not. Trimming and upper-casing the symbol while parsing, before duplicates are removed, is not a repair: ` abc` and `ABC` are the same stock, and the API trims and upper-cases symbols too.
4. Among valid rows with the same symbol and date: identical rows count as one duplicate. If they differ, keep the first and log a conflict. Keeping the first is a choice, not a correction: rejecting both would lose the day and show "No price data for this date" although the file has usable prices. The conflict is logged so it can be checked. If valid rows give one symbol different names or sectors, all their prices are kept, the first name and sector win, and a conflict is logged.
5. Upsert instruments and prices in one transaction. A failed import leaves the database as it was. A later import overwrites stored rows for the same symbol and date, because a new file is treated as a correction. Inside the transaction, for instruments and prices alike:
   - **Read** the stored rows for the file's symbols and date range in one query.
   - **Compare** in memory by key, with prices in paise. Each row is new, changed or unchanged, which gives the counts for the summary.
   - **Write** only the new and changed rows, with one bulk `INSERT ... ON CONFLICT DO UPDATE` in parameterized raw SQL, because Prisma has no bulk upsert.

   The reason is round trips. One `upsert()` per row is 441 trips or more; at about 100 ms each to a remote database that is about 44 seconds, and Prisma's interactive transactions time out after 5 seconds by default. `upsert()` also doesn't say whether it inserted, updated or changed nothing.
6. Print a summary: rows read, inserted, updated, unchanged, duplicates, and each rejected row with its reason. Exit with a non-zero code only when the import itself fails, not because rows were rejected.

Running it twice changes nothing: the second run reports 0 inserted, 0 updated and 441 unchanged price rows.

## 5. Brief rules

All windows are counted in **that stock's own trading days**, not calendar days. "Previous 20 days" means the 20 rows before the brief date and does not include the brief date.

| Fact | Calculation |
|---|---|
| Close | Close on the brief date |
| Previous close | Close on that stock's previous trading day, shown with its date: "Previous close: ₹X on 3 Dec" |
| Day change % | (close − previous trading day's close) ÷ previous close × 100 |
| Volume ratio | Volume on the brief date ÷ average volume of the previous 20 days |
| 20-day high, low | Highest and lowest **close** in the previous 20 days |

| Flag | Level | Rule |
|---|---|---|
| Large move | Critical | change is 5% or more, up or down |
| Notable move | Caution | change is 2% or more and below 5%, up or down |
| Volume spike | Caution | volume ratio is 2.0 or more |
| New 20-day high | Info | close is above the 20-day high |
| New 20-day low | Info | close is below the 20-day low |

**Exact comparisons.** Flags are decided on exact integers, not on rounded or floating-point numbers. Prices are handled in paise. With `move = |close − prev|`: Large is `move × 100 >= 5 × prev`; Notable is `move × 100 >= 2 × prev` when it isn't Large; Volume spike is `volume × 20 >= 2 × (sum of the 20 volumes)`. Rounding happens only when a number is displayed. When rounding would make a number look like it reached a flag limit that it didn't reach, it is rounded towards zero instead. So 4.996% displays as 4.99% and is Notable, and a volume ratio of 1.96 displays as 1.9 with no Volume spike.

**Order of cards.** Highest flag level first (Critical, Caution, Info, none), then the size of the day change, largest first, ignoring its sign. Ties go by symbol, A to Z. The size comparison is exact too, in paise and without dividing: A moved more than B when `|changeA| × prevB > |changeB| × prevA`, where `change = close − prev`. This comparison uses `BigInt`, because two prices near the import limit multiply to far more than `Number.MAX_SAFE_INTEGER`, and rounding could swap two cards.

### Cases the assignment leaves open

| Case | Decision |
|---|---|
| Fewer than 21 trading days up to and including the brief date | Show "Not enough history" and no flags. Show close, previous close and day change, which need only two days. Leave out volume ratio, high and low. It sorts in the "none" group by its day change, as the rule says |
| Only one trading day of data | Same, without a previous close or day change. It sorts after every card in the "none" group that has a day change, and before the "No price data for this date" cards. Ties go by symbol |
| A watchlist stock has no price row on the brief date, but others do | Show a card that says "No price data for this date", with no facts and no flags, after all other cards. Ties go by symbol. Showing an older price as if it were today's would be wrong. The card doesn't say "no trade", because the app can't know that: the stock may not have traded, or the import may have rejected its row |
| The date has no data for any stock | 404, `NO_DATA_FOR_DATE` |
| Average volume is 0 | No volume ratio and no Volume spike |
| The watchlist is empty | 200 with no cards; the page says how to add a stock |
| The change rounds to 0.00% | The sentence says "little changed (0.00%)", not "up 0.00%" |

### The sentence

Built from a template, using only calculated facts:

> ALPHAENG closed at ₹1,412.71, up 3.20%, on 2.6 times its 20-day average volume.

A part without data is left out:

- No volume ratio: "HORIZONAUTO closed at ₹466.44, up 0.05%."
- Only one trading day: "HORIZONAUTO closed at ₹466.44."

Prices use Indian digit grouping (`en-IN`). Change has 2 decimals and volume ratio has 1.

## 6. API

| Request | Success | Errors |
|---|---|---|
| `GET /instruments` | 200, list | |
| `GET /watchlist` | 200, list | |
| `POST /watchlist` with `{ "symbol": "ALPHAENG" }` | 201 | 400 bad body, 404 unknown symbol, 409 already there |
| `DELETE /watchlist/:symbol` | 204 | 404 not on the watchlist |
| `GET /brief?date=YYYY-MM-DD` | 200. Without a date: the latest date in the data | 400 bad date, 404 no data for that date |
| `GET /health` | 200 when the database answers within 2 seconds | 503 |

Symbols are trimmed and upper-cased. Every error has the same shape, and an unexpected one never shows a stack trace:

```json
{ "error": { "code": "UNKNOWN_SYMBOL", "message": "No stock with symbol ABC." } }
```

The brief query reads at most 21 price rows per stock, in one round trip:

```sql
SELECT w.symbol, p.trade_date, p.close, p.volume
FROM watchlist_items w
LEFT JOIN LATERAL (
  SELECT trade_date, close, volume
  FROM daily_prices
  WHERE symbol = w.symbol AND trade_date <= $1
  ORDER BY trade_date DESC
  LIMIT 21
) p ON true
ORDER BY w.symbol, p.trade_date DESC
```

- For each stock, Postgres can start at the brief date in the primary key index `(symbol, trade_date)`, walk backwards and stop after 21 rows. A `ROW_NUMBER()` window query returns the same rows but reads the stock's whole history up to that date first.
- `LEFT JOIN` keeps a stock with no rows, so it still gets its "No price data for this date" card. A stock whose newest row is older than the brief date gets the same card.
- There is no separate count of history. 21 rows mean there is enough; fewer rows are the number of days to show.
- When it is built, check with `EXPLAIN ANALYZE` on a larger generated data set that it stops at 21 rows per stock.

The engine does all the calculations.

Each card in the brief response includes the previous close and its date (`YYYY-MM-DD`). Both are null when there is no previous trading day or no price data for the brief date. Every card has the same fields, with null for a fact the stock doesn't have. Prices are whole paise.

## 7. Web app

- `/` is the brief: "Data as of 17 Dec 2026", then one card per stock with its facts, flags and sentence.
- `/watchlist` adds and removes stocks.
- Flags show their level by colour **and** text, so colour is never the only signal.
- Loading, empty and error states exist for both pages. It works from 360 px wide.
- A small line on the page says that the data is fictional and the brief is not advice.

## 8. Expected result for 17 Dec 2026

Calculated separately from the application, straight from the sample sheet. The app must match it with all 8 stocks on the watchlist.

| # | Symbol | Close | Change % | Volume ratio | 20-day high | 20-day low | Flags |
|---|---|---|---|---|---|---|---|
| 1 | DELTAPOWER | 337.43 | −6.40 | 3.06 | 360.51 | 333.40 | Large move, Volume spike |
| 2 | FALCONIT | 1636.92 | 5.78 | 1.01 | 1592.95 | 1494.95 | Large move, New 20-day high |
| 3 | ALPHAENG | 1412.71 | 3.20 | 2.64 | 1385.55 | 1274.00 | Notable move, Volume spike, New 20-day high |
| 4 | BHARATCHEM | 702.29 | −0.85 | 1.18 | 708.30 | 675.98 | none |
| 5 | CORALBANK | 771.40 | 0.40 | 0.92 | 811.70 | 768.32 | none |
| 6 | GANGAPHARMA | 816.95 | 0.22 | 1.19 | 856.76 | 793.81 | none |
| 7 | HORIZONAUTO | 466.44 | 0.05 | | | | Not enough history (15 days) |
| 8 | EVERGREENFMCG | 1827.50 | 0.00 | 1.11 | 1903.64 | 1825.12 | none |

Import: 445 rows read, 441 stored, 1 exact duplicate (ALPHAENG, 4 Nov) and 3 rejected (BHARATCHEM 11 Dec, volume; EVERGREENFMCG 4 Dec, negative close; CORALBANK, date). BHARATCHEM 11 Dec and EVERGREENFMCG 4 Dec must still exist, from their valid rows. On 4 Dec GANGAPHARMA has no row, which tests "No price data for this date".

If the app and this table disagree, find out why before changing either.

## 9. Tests

- **Engine:** each calculation; each percentage and volume flag just below, exactly at and just above its limit, with moves up and down; New 20-day high and New 20-day low, each with the close just inside, equal to and just beyond the old value (equal gives no flag); a stock with no row on the brief date gets the "No price data for this date" card, even when it has older rows; several flags on one stock; 20 days against 21; a gap in trading days; every ordering rule including ties; the sentence for up, down and little changed; display rounding towards zero just below a limit (4.996% shows as 4.99%, a volume ratio of 1.96 as 1.9).
- **Import:** each rejection reason; duplicates; the broken row before and after its valid twin; two runs give the same rows, and the second reports 0 inserted, 0 updated and 441 unchanged.
- **API:** success and every error in section 6, against a real Postgres.
- **Whole path:** import the sample file, ask for the 17 Dec brief, compare with section 8.

## 10. Left out on purpose

Login, several users, live market data, caching, and a rate limit, which the public live version would need.

Known limitation: anyone with the live link can change the shared watchlist, through the web page or the API. They can't change prices. The fix is login, with a watchlist per user.

With more time: a table of past import runs, NestJS if the API grew, a stored brief per date, and for very large files a staging table loaded with `COPY`, then compared and upserted in SQL.

Extras, only after the core is tested: a date picker on the brief page, and a GitHub Actions workflow that runs the tests.
