import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3100";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: { baseURL },
  webServer: { env: { AI_PROVIDER: "mock", AI_LIVE_ENABLED: "false", DATABASE_URL: "" }, command: "npm run dev -- --port 3100", url: baseURL, timeout: 120000 },
});
