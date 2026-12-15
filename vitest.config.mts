import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    environment: "node",
    // Tests share one local data folder, so run files one after another.
    fileParallelism: false,
    include: ["tests/**/*.test.ts"],
    env: { SWIPE_DATA_DIR: path.resolve(import.meta.dirname, ".data-test"), SWIPE_FORCE_FILE_STORE: "1" },
  },
});
