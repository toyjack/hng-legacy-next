import { defineConfig, devices } from "@playwright/test";

// Runs against a running deployment: BASE_URL=https://<preview>.vercel.app bun run e2e
// (default: the local dev / start server on port 3000). Files are *.e2e.ts so `bun test` skips them.
export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  timeout: 60_000,
  retries: 1,
  reporter: [["list"]],
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3000", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: "**/mobile.e2e.ts" },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: "**/mobile.e2e.ts" },
  ],
});
