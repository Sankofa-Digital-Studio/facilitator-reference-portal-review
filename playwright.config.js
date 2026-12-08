import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testMatch: "browser.spec.js",
  use: { baseURL: "http://127.0.0.1:4173" },
  webServer: { command: "node serve.js", port: 4173 },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit-mobile", use: { ...devices["iPhone 13"] } },
  ],
});
