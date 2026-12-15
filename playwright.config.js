import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORTAL_PORT || 4173);

export default defineConfig({
  testMatch: "browser.spec.js",
  use: { baseURL: "http://127.0.0.1:" + port },
  webServer: { command: "node serve.js", port },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit-mobile", timeout: 90_000, use: { ...devices["iPhone 13"] } },
  ],
});
