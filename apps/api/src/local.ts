import { z } from "zod";
import app from "./app.js";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
});

const { PORT } = envSchema.parse(process.env);

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`API listening on http://localhost:${String(PORT)}`);
});
