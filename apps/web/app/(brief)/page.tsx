import { connection } from "next/server";
import { getApiUrl } from "../../lib/env";
import { BriefContent } from "./brief-content";

export default async function BriefPage() {
  // Without this, Next.js would read the brief once, at build time.
  await connection();
  return (
    <>
      <h1>Morning brief</h1>
      <BriefContent apiUrl={getApiUrl()} />
    </>
  );
}
