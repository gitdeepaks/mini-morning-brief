import { z } from "zod";

const envSchema = z.object({
  API_URL: z.url({ protocol: /^https?$/ }),
});

export function getApiUrl(): string {
  return envSchema.parse(process.env).API_URL;
}
