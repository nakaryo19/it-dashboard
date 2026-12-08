import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    // 検索 UI を表示させつつ、実際の ai-service と OpenAI は呼ばない。
    // 起動済みの dev サーバーを再利用する場合、この指定は反映されない。
    env: {
      AI_SERVICE_URL: "http://127.0.0.1:9",
      AI_SERVICE_API_KEY: "e2e-dummy",
    },
  },
});
