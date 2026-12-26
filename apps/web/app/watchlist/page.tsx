import type { Metadata } from "next";
import { connection } from "next/server";
import { getApiUrl } from "../../lib/env";
import { WatchlistContent } from "./watchlist-content";

export const metadata: Metadata = { title: "Watchlist" };

export default async function WatchlistPage() {
  await connection();
  return (
    <>
      <h1>Watchlist</h1>
      <WatchlistContent apiUrl={getApiUrl()} />
    </>
  );
}
