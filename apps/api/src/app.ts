import express from "express";
import { z } from "zod";
import { createApi } from "./create-api.js";
import { createDatabase, databaseUrlSchema } from "./database.js";

const { DATABASE_URL } = z.object({ DATABASE_URL: databaseUrlSchema }).parse(process.env);

// Vercel looks for a file named app that imports express and exports the app.
const app = express();
app.use(createApi(createDatabase(DATABASE_URL)));

export default app;
