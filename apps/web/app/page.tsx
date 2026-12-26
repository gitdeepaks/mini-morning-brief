import { connection } from "next/server";
import { UNAVAILABLE, UNEXPECTED } from "../lib/call-api";
import { getApiUrl } from "../lib/env";
import { getHealth, type ApiHealth } from "../lib/get-health";

const messages: Record<ApiHealth, string> = {
  up: "The API is running.",
  unreachable: UNAVAILABLE,
  unavailable: UNAVAILABLE,
  "invalid response": UNEXPECTED,
};

export default async function HomePage() {
  // Without this, Next.js would check the API once, at build time.
  await connection();
  const health = await getHealth(getApiUrl());

  return (
    <>
      <h1>Mini Morning Brief</h1>
      <p role="status">{messages[health]}</p>
    </>
  );
}
