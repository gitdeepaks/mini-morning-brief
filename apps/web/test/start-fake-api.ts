import { createServer } from "node:http";
import { onTestFinished } from "vitest";

export type Answer = { status: number; body?: unknown };

// Answers "METHOD /path" with the given status and JSON. Anything else gets the API's own 404.
export async function startFakeApi(answers: Record<string, Answer>): Promise<string> {
  const server = createServer((request, response) => {
    const { status, body } = answers[`${request.method ?? ""} ${request.url ?? ""}`] ?? apiError(404, "NOT_FOUND", "No route.");
    response.statusCode = status;
    response.end(body === undefined ? "" : JSON.stringify(body));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  onTestFinished(() => {
    server.close();
    server.closeAllConnections();
  });
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("Expected a TCP address");
  return `http://127.0.0.1:${String(address.port)}`;
}

export function apiError(status: number, code: string, message: string): Answer {
  return { status, body: { error: { code, message } } };
}

export const DATABASE_DOWN: Record<string, Answer> = {
  "GET /health": apiError(503, "DATABASE_UNAVAILABLE", "The database can't be reached."),
  "GET /instruments": apiError(500, "INTERNAL_ERROR", "Something went wrong."),
  "GET /watchlist": apiError(500, "INTERNAL_ERROR", "Something went wrong."),
};

// Nothing listens on port 1.
export const NO_API = "http://127.0.0.1:1";
