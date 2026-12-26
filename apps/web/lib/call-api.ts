import { errorResponseSchema } from "@mini-morning-brief/contracts";
import type { z } from "zod";
import { getHealth } from "./get-health";
import { sendRequest, type ApiRequest, type Reply } from "./send-request";

// A failure carries a message that can be shown as it is.
export type ApiResult<Data> = { ok: true; data: Data } | { ok: false; message: string };

export const UNAVAILABLE = "The API or its database is unavailable. Please try again in a moment.";
export const UNEXPECTED = "The API answered, but not in the expected format.";

export async function callApi<Data>(
  apiUrl: string,
  path: string,
  schema: z.ZodType<Data>,
  request?: ApiRequest,
): Promise<ApiResult<Data>> {
  const reply = await sendRequest(apiUrl, path, request);
  if (reply === null) return { ok: false, message: UNAVAILABLE };
  if (!reply.ok) return { ok: false, message: await explainError(apiUrl, reply) };
  const answer = schema.safeParse(reply.json);
  return answer.success ? { ok: true, data: answer.data } : { ok: false, message: UNEXPECTED };
}

async function explainError(apiUrl: string, reply: Reply): Promise<string> {
  // The API says only "Something went wrong" when a query fails, so ask whether its database is down.
  if (reply.status >= 500 && ["unavailable", "unreachable"].includes(await getHealth(apiUrl))) return UNAVAILABLE;
  const answer = errorResponseSchema.safeParse(reply.json);
  return answer.success ? answer.data.error.message : UNEXPECTED;
}
