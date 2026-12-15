import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: { SWIPE_DATA_DIR: path.resolve(import.meta.dirname, ".data-test"), SWIPE_FORCE_FILE_STORE: "1" },
  },
});
