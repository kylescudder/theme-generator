import { defineConfig, devices } from '@playwright/test'

// `bun run test:e2e` (scripts/e2e.ts) picks a free port and passes it in.
// PLAYWRIGHT_BASE_URL points the suite at an already running build instead,
// such as the production container in CI.
const port = Number(process.env.E2E_PORT ?? 44321)
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${port}`
// E2E_RUN_NAME keeps a second run's reports apart, e.g. against the container
const runName = process.env.E2E_RUN_NAME ? `-${process.env.E2E_RUN_NAME}` : ''

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  retries: 0,
  outputDir: `test-results${runName}`,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: `playwright-report${runName}` }],
    ['json', { outputFile: `test-results${runName}/results.json` }]
  ],
  use: {
    baseURL,
    screenshot: 'on',
    // E2E_VIDEO=1 records every test, for PR evidence
    video: process.env.E2E_VIDEO ? 'on' : 'off',
    trace: 'retain-on-failure'
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'] },
      grepInvert: /@mobile/
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'] },
      grep: /@mobile/
    }
  ],
  // Serve the static build, as production does, rather than the dev server
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: `bun run build && bunx --no-install astro preview --ignore-lock --host 127.0.0.1 --port ${port}`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 120_000
      }
})
