import { healthResponseSchema } from "@mini-morning-brief/contracts";

export type ApiHealth = "up" | "unreachable" | "invalid response";

export async function getHealth(apiUrl: string, timeoutMs = 5000): Promise<ApiHealth> {
  const reply = await fetchHealth(apiUrl, timeoutMs);
  if (reply === null) return "unreachable";
  return reply.ok && isHealthResponse(reply.text) ? "up" : "invalid response";
}

async function fetchHealth(apiUrl: string, timeoutMs: number) {
  try {
    const response = await fetch(new URL("/health", apiUrl), {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    // Read the body here too: the connection can still fail after the headers arrive.
    return { ok: response.ok, text: await response.text() };
  } catch {
    return null;
  }
}

function isHealthResponse(text: string): boolean {
  try {
    return healthResponseSchema.safeParse(JSON.parse(text)).success;
  } catch {
    return false;
  }
}
