"use client";

import type { InstrumentResponse } from "@mini-morning-brief/contracts";
import { useActionState, type SubmitEvent } from "react";
import { addStock, removeStock, type ChangeResult } from "./actions";
import { WATCHLIST_HEADING_ID } from "./heading-id";
import styles from "./watchlist.module.css";

export function AddStockForm({ choices }: { choices: InstrumentResponse[] }) {
  const [result, action, pending] = useActionState(async (_previous: ChangeResult | null, form: FormData) => {
    const added = await addStock(form);
    // Adding the last stock removes this form, and the keyboard focus with it.
    if (added.ok && choices.length === 1) focusWatchlistHeading();
    return added;
  }, null);

  return (
    <form action={action} onSubmit={pending ? ignoreSubmit : undefined}>
      <label htmlFor="symbol">Add a stock</label>
      <div className={styles.addRow}>
        <select id="symbol" name="symbol" defaultValue="" autoComplete="off" aria-describedby="add-result" aria-invalid={result?.ok === false}>
          <option value="">Choose a stock…</option>
          {choices.map(({ symbol, name }) => (
            <option key={symbol} value={symbol}>{`${symbol} – ${name}`}</option>
          ))}
        </select>
        <button type="submit" className="primary" aria-disabled={pending}>{pending ? "Adding…" : "Add"}</button>
      </div>
      <p id="add-result" role="status" className={result?.ok === false ? "problem" : "hint"}>{pending ? "" : result?.message}</p>
    </form>
  );
}

export function RemoveStockForm({ symbol }: { symbol: string }) {
  const [result, action, pending] = useActionState(async (_previous: ChangeResult | null, form: FormData) => {
    const removed = await removeStock(form);
    // The button disappears with its row, so the keyboard focus needs a new place.
    if (removed.ok) focusWatchlistHeading();
    return removed;
  }, null);

  return (
    <form action={action} onSubmit={pending ? ignoreSubmit : undefined} className={styles.remove}>
      <input type="hidden" name="symbol" value={symbol} />
      <button type="submit" aria-label={`Remove ${symbol}`} aria-disabled={pending}>{pending ? "Removing…" : "Remove"}</button>
      <p role="status" className="problem">{pending || result?.ok !== false ? "" : result.message}</p>
    </form>
  );
}

// Used instead of disabling the button, which would drop the keyboard focus.
function ignoreSubmit(event: SubmitEvent) {
  event.preventDefault();
}

function focusWatchlistHeading() {
  document.getElementById(WATCHLIST_HEADING_ID)?.focus();
}
