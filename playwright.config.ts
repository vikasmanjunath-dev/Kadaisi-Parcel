import { defineConfig } from '@playwright/test'

const sizes = { mobile: { width: 390, height: 844 }, tablet: { width: 768, height: 1024 }, desktop: { width: 1440, height: 900 } }

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 12_000, toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173', serviceWorkers: 'block' },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173', reuseExistingServer: false, timeout: 600_000 },
  projects: [
    ...Object.entries(sizes).flatMap(([name, viewport]) => (['light', 'dark'] as const).map((colorScheme) => ({
      name: `flow-${name}-${colorScheme}`, testMatch: 'flow.spec.ts', use: { viewport, colorScheme },
    }))),
    { name: 'a11y', testMatch: 'a11y.spec.ts', use: { viewport: sizes.mobile } },
    { name: 'account', testMatch: 'account.spec.ts', use: { viewport: sizes.mobile } },
    { name: 'site', testMatch: /(site|pages|polish|seo)\.spec\.ts/ },
    { name: 'responsive', testMatch: 'responsive.spec.ts' },
    // other engines run the desktop website: pages, film, 3D world and headers
    ...(['firefox', 'webkit'] as const).map((browserName) => ({
      name: browserName, testMatch: /(site|pages|world|hardening|account|flow)\.spec\.ts/, use: { browserName, viewport: { width: 1440, height: 900 } },
    })),
    { name: 'hardening', testMatch: 'hardening.spec.ts', use: { serviceWorkers: 'block' } },
    { name: 'world', testMatch: 'world.spec.ts', use: { viewport: sizes.mobile } },
    { name: 'perf', testMatch: 'perf.spec.ts' },
    { name: 'visual', testMatch: 'visual.spec.ts', use: { viewport: sizes.mobile } },
  ],
})
