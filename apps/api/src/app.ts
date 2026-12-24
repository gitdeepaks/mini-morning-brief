import type { HealthResponse } from "@mini-morning-brief/contracts";
import express from "express";

const app = express();

app.get("/health", (_request, response) => {
  const body: HealthResponse = { status: "ok" };
  response.json(body);
});

export default app;
