import { createServer, type RequestListener, type Server } from "node:http";
import { afterEach, expect, test } from "vitest";
import { getHealth } from "./get-health";

let server: Server | undefined;

afterEach(() => {
  server?.close();
  server?.closeAllConnections();
});

async function startFakeApi(respond: RequestListener): Promise<string> {
  const started = createServer(respond);
  server = started;
  await new Promise<void>((resolve) => started.listen(0, "127.0.0.1", resolve));
  const address = started.address();
  if (address === null || typeof address === "string") throw new Error("Expected a TCP address");
  return `http://127.0.0.1:${String(address.port)}`;
}

test("reports up when the API answers with the agreed shape", async () => {
  const apiUrl = await startFakeApi((request, response) => {
    response.statusCode = request.url === "/health" ? 200 : 404;
    response.end(JSON.stringify({ status: "ok" }));
  });

  expect(await getHealth(apiUrl)).toBe("up");
});

test("reports unreachable when nothing is listening", async () => {
  const apiUrl = await startFakeApi(() => undefined);
  await new Promise((resolve) => server?.close(resolve));

  expect(await getHealth(apiUrl)).toBe("unreachable");
});

test.each([
  { name: "a wrong shape", status: 200, body: JSON.stringify({ status: "fine" }) },
  { name: "something other than JSON", status: 200, body: "<h1>Sign in</h1>" },
  { name: "an error status", status: 500, body: JSON.stringify({ status: "ok" }) },
])("reports an invalid response when the API sends $name", async ({ status, body }) => {
  const apiUrl = await startFakeApi((_request, response) => {
    response.statusCode = status;
    response.end(body);
  });

  expect(await getHealth(apiUrl)).toBe("invalid response");
});

test.each([
  { name: "never answers", sendHeaders: false },
  { name: "stalls after the headers", sendHeaders: true },
])("reports unreachable when the API $name", async ({ sendHeaders }) => {
  const apiUrl = await startFakeApi((_request, response) => {
    if (sendHeaders) response.flushHeaders();
  });

  expect(await getHealth(apiUrl, 100)).toBe("unreachable");
});
