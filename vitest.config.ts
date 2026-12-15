import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: { SWIPE_DATA_DIR: path.resolve(__dirname, ".data-test"), SWIPE_FORCE_FILE_STORE: "1" },
  },
});
