"use server";

import { addToWatchlistRequestSchema, instrumentSchema, symbolSchema } from "@mini-morning-brief/contracts";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { callApi } from "../../lib/call-api";
import { getApiUrl } from "../../lib/env";

export type ChangeResult = { ok: boolean; message: string };

export async function addStock(form: FormData): Promise<ChangeResult> {
  const request = addToWatchlistRequestSchema.safeParse({ symbol: form.get("symbol") });
  if (!request.success) return { ok: false, message: "Choose a stock first." };
  const added = await callApi(getApiUrl(), "/watchlist", instrumentSchema, { method: "POST", body: request.data });
  return finishChange(added, `${request.data.symbol} added.`);
}

export async function removeStock(form: FormData): Promise<ChangeResult> {
  const symbol = symbolSchema.safeParse(form.get("symbol"));
  if (!symbol.success) return { ok: false, message: "This stock can't be removed." };
  // A 204 has no body.
  const removed = await callApi(getApiUrl(), `/watchlist/${encodeURIComponent(symbol.data)}`, z.undefined(), { method: "DELETE" });
  return finishChange(removed, `${symbol.data} removed.`);
}

function finishChange(result: { ok: true } | { ok: false; message: string }, doneMessage: string): ChangeResult {
  if (!result.ok) return { ok: false, message: result.message };
  // The brief depends on the watchlist, so every page is refreshed.
  revalidatePath("/", "layout");
  return { ok: true, message: doneMessage };
}
