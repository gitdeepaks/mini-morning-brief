import type { CardResponse } from "@mini-morning-brief/contracts";
import type { ReactNode } from "react";
import { formatChange, formatDayAndMonth, formatPrice } from "../../lib/format";
import styles from "./brief.module.css";

export function BriefCard({ card, name }: { card: CardResponse; name: string | undefined }) {
  return (
    <article className={styles.card}>
      <h2>
        <span translate="no">{card.symbol}</span> <span className={styles.name}>{name}</span>
      </h2>
      {card.close === null ? null : (
        <p className={styles.price}>
          <strong>{formatPrice(card.close)}</strong> {card.changePercent === null ? null : <span>{formatChange(card.changePercent)}</span>}
        </p>
      )}
      <Flags flags={card.flags} />
      <MissingData card={card} />
      {card.sentence === null ? null : <p>{card.sentence}</p>}
      <OtherFacts card={card} />
    </article>
  );
}

function Flags({ flags }: Pick<CardResponse, "flags">) {
  if (flags.length === 0) return null;
  return (
    <ul className={styles.flags}>
      {flags.map(({ name, level }) => <li key={name} data-level={level}>{`${level}: ${name}`}</li>)}
    </ul>
  );
}

function MissingData({ card: { status, tradingDays } }: { card: CardResponse }) {
  if (status === "noPriceData") return <p className="hint">No price data for this date</p>;
  if (tradingDays === null) return null;
  return <p className="hint">{`Not enough history (${String(tradingDays)} ${tradingDays === 1 ? "day" : "days"})`}</p>;
}

function OtherFacts({ card }: { card: CardResponse }) {
  const { previousClose, previousCloseDate, volumeRatio, twentyDayHigh, twentyDayLow } = card;
  if (previousClose === null && volumeRatio === null) return null;
  return (
    <dl className={styles.facts}>
      {previousClose === null || previousCloseDate === null ? null : (
        <Fact label="Previous close">{`${formatPrice(previousClose)} on ${formatDayAndMonth(previousCloseDate)}`}</Fact>
      )}
      {volumeRatio === null ? null : <Fact label="Volume">{`${volumeRatio} times the 20-day average`}</Fact>}
      {twentyDayHigh === null ? null : <Fact label="20-day high">{formatPrice(twentyDayHigh)}</Fact>}
      {twentyDayLow === null ? null : <Fact label="20-day low">{formatPrice(twentyDayLow)}</Fact>}
    </dl>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt> <dd>{children}</dd>
    </div>
  );
}
