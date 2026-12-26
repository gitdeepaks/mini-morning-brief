import { briefResponseSchema, instrumentListSchema } from "@mini-morning-brief/contracts";
import Link from "next/link";
import { callApi } from "../../lib/call-api";
import { formatDate } from "../../lib/format";
import { LoadProblem } from "../components/load-problem";
import { BriefCard } from "./brief-card";
import styles from "./brief.module.css";

export async function BriefContent({ apiUrl }: { apiUrl: string }) {
  const [brief, instruments] = await Promise.all([
    callApi(apiUrl, "/brief", briefResponseSchema),
    callApi(apiUrl, "/instruments", instrumentListSchema),
  ]);
  if (!brief.ok) return <LoadProblem message={brief.message} />;
  const { date, cards } = brief.data;
  // The brief has only symbols. Without the names it is still worth showing.
  const names = new Map(instruments.ok ? instruments.data.map(({ symbol, name }) => [symbol, name]) : []);
  return (
    <>
      <p>Data as of <time dateTime={date}>{formatDate(date)}</time></p>
      {cards.length === 0 ? (
        <p className={styles.empty}>Your watchlist is empty. <Link href="/watchlist">Add a stock</Link> to see its card here.</p>
      ) : (
        <ol className={styles.cards}>
          {cards.map((card) => <li key={card.symbol}><BriefCard card={card} name={names.get(card.symbol)} /></li>)}
        </ol>
      )}
    </>
  );
}
