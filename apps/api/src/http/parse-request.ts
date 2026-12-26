import type { z } from "zod";
import { ApiError } from "./api-error.js";

export function parseRequest<Output>(schema: z.ZodType<Output>, input: unknown): Output {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  throw new ApiError(400, "BAD_REQUEST", result.error.issues.map(({ message }) => message).join(" "));
}
