import type { ErrorResponse } from "@mini-morning-brief/contracts";
import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "./api-error.js";

// What Express throws for a request it can't read, such as broken JSON or a badly encoded path.
const unreadableRequestSchema = z.object({ status: z.number().int().min(400).max(499) });

export function rejectUnknownRoute(request: Request): never {
  throw new ApiError(404, "NOT_FOUND", `No route for ${request.method} ${request.path}.`);
}

// Express recognises an error handler by its four parameters.
export function handleErrors(error: unknown, _request: Request, response: Response, next: NextFunction): void {
  if (response.headersSent) {
    next(error);
    return;
  }
  const { status, code, message } = toApiError(error);
  const body: ErrorResponse = { error: { code, message } };
  response.status(status).json(body);
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  const unreadable = unreadableRequestSchema.safeParse(error);
  if (unreadable.success) return new ApiError(unreadable.data.status, "BAD_REQUEST", "The request can't be read.");
  console.error(error);
  return new ApiError(500, "INTERNAL_ERROR", "Something went wrong.");
}
