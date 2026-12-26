import type { ErrorCode } from "@mini-morning-brief/contracts";

// An error the caller may see. Anything else thrown becomes a 500 without details.
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
  }
}
