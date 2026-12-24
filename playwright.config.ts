import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/browser', fullyParallel: true, workers: 2, timeout: 30_000, reporter: 'list',
  use: { baseURL: 'http://localhost:3000', channel: 'chrome', launchOptions: { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] } },
  webServer: { command: 'npm run dev', url: 'http://localhost:3000', reuseExistingServer: true },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 810 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
})
