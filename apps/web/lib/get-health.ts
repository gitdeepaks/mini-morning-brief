import { healthResponseSchema } from "@mini-morning-brief/contracts";
import { sendRequest } from "./send-request";

export type ApiHealth = "up" | "unreachable" | "unavailable" | "invalid response";

export async function getHealth(apiUrl: string, timeoutMs = 5000): Promise<ApiHealth> {
  const reply = await sendRequest(apiUrl, "/health", {}, timeoutMs);
  if (reply === null) return "unreachable";
  if (reply.status === 503) return "unavailable";
  return reply.ok && healthResponseSchema.safeParse(reply.json).success ? "up" : "invalid response";
}
