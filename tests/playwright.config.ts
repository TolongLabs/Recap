import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: true,
  timeout: 30_000,
  use: {
    baseURL: process.env.RECAP_URL || 'http://localhost:4199',
    viewport: { width: 1440, height: 900 },
    actionTimeout: 6000
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    ...(['firefox', 'webkit'] as const).map((browserName) => ({
      name: browserName,
      use: { browserName },
      grepInvert: /@chromium/
    }))
  ]
})
