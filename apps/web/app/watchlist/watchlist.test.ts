import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { apiError, DATABASE_DOWN, startFakeApi, type Answer } from "../../test/start-fake-api";
import { addStock, removeStock } from "./actions";
import { WatchlistContent } from "./watchlist-content";

const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));

const ALPHA = { symbol: "ALPHAENG", name: "Alpha Engineering Ltd", sector: "Capital Goods" };
const CORAL = { symbol: "CORALBANK", name: "Coral Bank Ltd", sector: "Banking" };

beforeEach(() => {
  revalidatePath.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

async function render(answers: Record<string, Answer>) {
  return renderToStaticMarkup(await WatchlistContent({ apiUrl: await startFakeApi(answers) }));
}

function lists(watchlist: unknown[], instruments: unknown[]) {
  return { "GET /watchlist": { status: 200, body: watchlist }, "GET /instruments": { status: 200, body: instruments } };
}

test("shows the stocks with a remove button each, and offers only the others", async () => {
  const html = await render(lists([ALPHA], [ALPHA, CORAL]));

  expect(html).toContain("Alpha Engineering Ltd");
  expect(html).toContain('aria-label="Remove ALPHAENG"');
  expect(html).toContain('<option value="CORALBANK">');
  expect(html).not.toContain('<option value="ALPHAENG">');
});

test("an empty watchlist says how to start", async () => {
  expect(await render(lists([], [ALPHA]))).toContain("No stocks yet. Choose one above to add it.");
});

test("when every stock is on the watchlist there is nothing to choose", async () => {
  const html = await render(lists([ALPHA], [ALPHA]));

  expect(html).toContain("Every stock is on your watchlist.");
  expect(html).not.toContain("<select");
});

test("without any imported stocks it says to import a price file", async () => {
  expect(await render(lists([], []))).toContain("There are no stocks to choose from. Import a price file first.");
});

test("a database that is down shows one alert instead of the lists", async () => {
  const html = await render(DATABASE_DOWN);

  expect(html).toContain('role="alert"');
  expect(html).toContain("The API or its database is unavailable.");
  expect(html).not.toContain("<select");
});

function form(symbol: string) {
  const data = new FormData();
  data.set("symbol", symbol);
  return data;
}

test("adding and removing a stock refreshes the pages", async () => {
  vi.stubEnv("API_URL", await startFakeApi({ "POST /watchlist": { status: 201, body: ALPHA }, "DELETE /watchlist/ALPHAENG": { status: 204 } }));

  expect(await addStock(form("ALPHAENG"))).toEqual({ ok: true, message: "ALPHAENG added." });
  expect(await removeStock(form("ALPHAENG"))).toEqual({ ok: true, message: "ALPHAENG removed." });
  expect(revalidatePath).toHaveBeenCalledTimes(2);
});

test("a refused change returns the API's message and refreshes nothing", async () => {
  vi.stubEnv(
    "API_URL",
    await startFakeApi({
      "POST /watchlist": apiError(409, "ALREADY_ON_WATCHLIST", "ALPHAENG is already on the watchlist."),
      "DELETE /watchlist/ALPHAENG": apiError(404, "NOT_ON_WATCHLIST", "ALPHAENG is not on the watchlist."),
    }),
  );

  expect(await addStock(form("ALPHAENG"))).toEqual({ ok: false, message: "ALPHAENG is already on the watchlist." });
  expect(await removeStock(form("ALPHAENG"))).toEqual({ ok: false, message: "ALPHAENG is not on the watchlist." });
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("adding without choosing a stock asks for one", async () => {
  expect(await addStock(new FormData())).toEqual({ ok: false, message: "Choose a stock first." });
});
