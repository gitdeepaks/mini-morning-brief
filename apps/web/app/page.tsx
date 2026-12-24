import { connection } from "next/server";
import { getApiUrl } from "../lib/env";
import { getHealth, type ApiHealth } from "../lib/get-health";

const messages: Record<ApiHealth, string> = {
  up: "The API is running.",
  unreachable: "The API is down or can't be reached. Please try again in a moment.",
  "invalid response": "The API answered, but not in the expected format.",
};

export default async function HomePage() {
  // Without this, Next.js would check the API once, at build time.
  await connection();
  const health = await getHealth(getApiUrl());

  return (
    <main>
      <h1>Mini Morning Brief</h1>
      <p role="status">{messages[health]}</p>
    </main>
  );
}
