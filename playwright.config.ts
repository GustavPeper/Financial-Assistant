import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3100";
const disposable = process.env.ASSISTANT_TEST_DATABASE ?? "";
if (disposable) {
  const url = new URL(disposable);
  if (url.hostname !== "127.0.0.1" || url.search || !/^\/financial_assistant_test_\d+$/.test(url.pathname))
    throw Error("Use a disposable local database");
}
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: { baseURL },
  webServer: { env: { AI_PROVIDER: "mock", AI_LIVE_ENABLED: "false", OLLAMA_MODEL: "", DATABASE_URL: disposable }, command: "npm run dev -- --port 3100", url: baseURL, timeout: 120000 },
});
