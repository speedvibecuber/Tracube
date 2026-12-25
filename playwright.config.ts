import { defineConfig } from "@playwright/test";
const base = process.env.PAGES_BASE || "/tracube/";
const baseURL = "http://localhost:4173" + base;
export default defineConfig({
  testDir: "tests",
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "npm run preview -- --port 4173 --strictPort",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
  workers: 1,
  timeout: 45000,
});
