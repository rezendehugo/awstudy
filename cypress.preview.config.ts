import { defineConfig } from "cypress";

export default defineConfig({
  allowCypressEnv: false,
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL ?? "http://127.0.0.1:4188",
    supportFile: "cypress/support/e2e.ts",
    specPattern: "pages-preview/tests/*.cy.ts",
    video: false,
    screenshotOnRunFailure: true,
    viewportHeight: 900,
    viewportWidth: 1440,
  },
  retries: { runMode: 1, openMode: 0 },
});
