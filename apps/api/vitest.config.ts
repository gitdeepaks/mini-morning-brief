import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: "src/test/migrate-test-database.ts",
    // The test files share one database and clear it.
    fileParallelism: false,
  },
});
