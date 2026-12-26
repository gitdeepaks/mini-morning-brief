export type ApiRequest = { method?: "GET" | "POST" | "DELETE"; body?: unknown };
export type Reply = { status: number; ok: boolean; json: unknown };

// Null when the API can't be reached in time.
export async function sendRequest(apiUrl: string, path: string, request: ApiRequest = {}, timeoutMs = 5000): Promise<Reply | null> {
  try {
    const response = await fetch(new URL(path, apiUrl), {
      method: request.method ?? "GET",
      ...(request.body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(request.body) }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    // Read the body here too: the connection can still fail after the headers arrive.
    return { status: response.status, ok: response.ok, json: parseJson(await response.text()) };
  } catch {
    return null;
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
