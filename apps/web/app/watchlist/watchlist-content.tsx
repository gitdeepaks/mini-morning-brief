import { instrumentListSchema, type InstrumentResponse } from "@mini-morning-brief/contracts";
import { callApi } from "../../lib/call-api";
import { LoadProblem } from "../components/load-problem";
import { WATCHLIST_HEADING_ID } from "./heading-id";
import { AddStockForm, RemoveStockForm } from "./watchlist-forms";
import styles from "./watchlist.module.css";

export async function WatchlistContent({ apiUrl }: { apiUrl: string }) {
  const [watchlist, instruments] = await Promise.all([
    callApi(apiUrl, "/watchlist", instrumentListSchema),
    callApi(apiUrl, "/instruments", instrumentListSchema),
  ]);
  if (!watchlist.ok) return <LoadProblem message={watchlist.message} />;
  if (!instruments.ok) return <LoadProblem message={instruments.message} />;
  return (
    <>
      <AddStock watchlist={watchlist.data} instruments={instruments.data} />
      <h2 id={WATCHLIST_HEADING_ID} tabIndex={-1}>{`On your watchlist (${String(watchlist.data.length)})`}</h2>
      <Stocks watchlist={watchlist.data} canAdd={instruments.data.length > 0} />
    </>
  );
}

function AddStock({ watchlist, instruments }: { watchlist: InstrumentResponse[]; instruments: InstrumentResponse[] }) {
  if (instruments.length === 0) return <p>There are no stocks to choose from. Import a price file first.</p>;
  const watched = new Set(watchlist.map(({ symbol }) => symbol));
  const choices = instruments.filter(({ symbol }) => !watched.has(symbol));
  if (choices.length === 0) return <p>Every stock is on your watchlist.</p>;
  return <AddStockForm choices={choices} />;
}

function Stocks({ watchlist, canAdd }: { watchlist: InstrumentResponse[]; canAdd: boolean }) {
  if (watchlist.length === 0) return <p className="hint">{canAdd ? "No stocks yet. Choose one above to add it." : "No stocks yet."}</p>;
  return (
    <ul className={styles.stocks}>
      {watchlist.map(({ symbol, name, sector }) => (
        <li key={symbol}>
          <div className={styles.stock}>
            <strong translate="no">{symbol}</strong>
            <span>{name}</span>
            <span className="hint">{sector}</span>
          </div>
          <RemoveStockForm symbol={symbol} />
        </li>
      ))}
    </ul>
  );
}
