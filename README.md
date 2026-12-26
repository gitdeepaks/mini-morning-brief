# Mini Morning Brief

A user keeps a watchlist of stocks. The app shows one card per stock for the latest day in the data: close, change, flags such as "Large move", and one plain sentence. It reports facts only. It gives no advice and no predictions, and it uses no AI model. The prices are fictional.

**Live:** <https://mini-morning-brief-xi.vercel.app>. There is one shared watchlist, and anyone with the link can change it.

[DESIGN.md](DESIGN.md) has the full rules, [GLOSSARY.md](GLOSSARY.md) the terms, and [docs/adr](docs/adr) the reasons behind the main decisions.

## Start it with Docker

You need only Docker. In the project folder:

```sh
docker compose up
```

This starts Postgres, creates the tables, imports `data/sample.csv`, then starts the API and the web app. The first start takes a few minutes, because it downloads and builds everything.

Open <http://localhost:3000/watchlist> and add some stocks, then open <http://localhost:3000>. The API is on <http://localhost:4000>. Stop with Ctrl+C. The watchlist is kept. `docker compose down --volumes` deletes all the data.

Every full start imports the sample file again, so it restores the sample's values for any stock and date it contains.

## Development setup

You need Node 24 and Docker. If the full app is running, stop it first, because it uses the same ports.

```sh
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
docker compose up -d --wait postgres
npm run db:migrate
npm run import -- data/sample.csv
npm run dev
```

The example values work as they are. The database is on port 5433, and it is the same one the full Docker start uses.

Checks:

```sh
npm run typecheck
npm run lint
npm run test
npm run build
```

The tests need Postgres running. They use their own database, `brief_test`, so they don't touch your data.

## Import another price file

With the development setup:

```sh
npm run import -- path/to/prices.csv
```

With Docker only:

```sh
docker compose run --rm -v "$PWD/prices.csv:/prices.csv:ro" import node dist/import/main.js /prices.csv
```

The file must be UTF-8 and start with `date,symbol,name,sector,open,high,low,close,volume`. A new file corrects stored rows for the same stock and date, and running it twice changes nothing.

## Where things live

| Folder | What |
|---|---|
| `apps/api/src/import` | Reads, checks and stores the price file |
| `apps/api/src/brief` | The brief rules, starting at `build-brief.ts`, and the `/brief` route |
| `apps/api/src/watchlist` | The routes for stocks and the watchlist |
| `apps/api/prisma` | Tables and migrations |
| `apps/web/app` | The two pages |
| `packages/contracts` | The request and response shapes both apps check |

## Bad rows

Each row is checked first, then duplicates are removed, then the rest is stored in one transaction. A bad row is reported with its line and reason, never repaired. The only clean-up is trimming spaces around a symbol and upper-casing it. The sample file has 445 rows and 441 are stored:

| Line | Row | What happens |
|---|---|---|
| 145 | BHARATCHEM, 11 Dec, no volume | Rejected. The good row for that day, on line 176, is stored |
| 322 | CORALBANK, date `2026-13-01` | Rejected, because there is no month 13 |
| 395 | EVERGREENFMCG, 4 Dec, close of -5 | Rejected. The good row for that day, on line 177, is stored |
| 153 | ALPHAENG, 4 Nov, same as line 7 | Counted as a duplicate and stored once |

If two valid rows for the same stock and day differ, the first is kept and the conflict is reported.

## Key decisions

| Decision | Why | Trade-off |
|---|---|---|
| Express, not NestJS | The assignment accepts it, and it is small and easy to explain and change | Less built-in structure for a larger team |
| Flags compare whole paise, not percentages | Exactly 5% must count as 5%, and decimals in code can miss it | The rules are written as multiplications, which are harder to read |
| Rules are plain functions without a database | Easy to test and explain | One more step between the query and the page |
| The query reads at most 21 rows per stock | It stays fast as history grows | Raw SQL instead of Prisma's own queries |
| The browser talks only to Next.js | One API address, no CORS setup | One more network call per page |

Cases the assignment left open:

- **Fewer than 21 trading days:** the card says "Not enough history" and has no flags.
- **No price for the day, but other stocks have one:** the card says "No price data for this date" and comes last. An older price is never shown as today's.
- **No prices at all for a date:** the API answers 404.
- **Just below a limit:** 4.996% is shown as 4.99%, so the number never contradicts the flag.
- **Average volume of 0:** no volume ratio and no Volume spike.
- **Same size of change:** cards go by symbol, A to Z.

## Known limits

- There is no login. Anyone with the live link can change the one shared watchlist, so it may not hold all 8 stocks when you open it.
- The web page shows only the latest day. The API takes any date: `/brief?date=2026-12-04`.
- The live database sleeps after 5 minutes without use, so the first load after that is slower.
- The checks aren't run automatically on GitHub.

With more time I would add login with a watchlist per user, automatic checks on GitHub, a date picker, and a record of past imports.

## Time spent

About three days from start to finish (23 to 26 December), alongside other work.

## How I used AI tools

I used Claude and Claude Code throughout, and directed the work.

- **Design:** I made the design decisions. Claude helped me think them through and draft DESIGN.md.
- **Code:** Claude Code wrote the code, tests and Docker setup in this repository, in separate pull requests that I directed.
- **Brief rules:** I wrote my own versions of `calculateFacts`, `flagsFor` and `compareCards` to make sure I understood the flow. Claude Code wrote the versions in this repository, to keep the code consistent.
- **Checks:** AI tools also reviewed the changes. The brief for 17 December was compared with a table calculated separately from the app.
