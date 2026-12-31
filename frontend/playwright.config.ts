// Developer: Nawfal Aadil S (Co-Founder)
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:18080",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [
    {
      name: "chromium-desktop",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chrome",
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: process.env.PLAYWRIGHT_SKIP_WEBSERVER
    ? undefined
    : [
        {
          command:
            process.platform === "win32"
              ? ".venv\\Scripts\\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 18000"
              : ".venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 18000",
          cwd: "../backend",
          url: "http://127.0.0.1:18000/health",
          reuseExistingServer: false,
          timeout: 60_000,
        },
        {
          command: "npx vite --host 127.0.0.1 --port 18080 --strictPort",
          cwd: ".",
          env: {
            VITE_PROXY_TARGET: "http://127.0.0.1:18000",
            VITE_BYPASS_LAUNCH_GATE: "true",
          },
          url: "http://127.0.0.1:18080",
          reuseExistingServer: false,
          timeout: 60_000,
        },
      ],
});
