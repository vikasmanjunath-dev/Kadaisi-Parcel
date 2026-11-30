import { expect, test } from '@playwright/test'
import { stubExternal } from './util'

test('security headers are sent and nothing is blocked by the content policy', async ({ page }) => {
  await stubExternal(page)
  await page.addInitScript(() => {
    const w = window as unknown as { blocked: string[] }
    w.blocked = []
    addEventListener('securitypolicyviolation', (e) => w.blocked.push(`${e.violatedDirective} ${e.blockedURI}`))
  })
  for (const path of ['/', '/pricing', '/world', '/track/KP0000000000', '/login']) {
    const res = await page.goto(path)
    expect(res!.headers()['content-security-policy']).toContain("default-src 'self'")
    expect(res!.headers()['x-content-type-options']).toBe('nosniff')
    await page.getByRole('heading', { level: 1 }).first().waitFor()
    await page.mouse.move(100, 200); await page.mouse.move(200, 300)
    await page.waitForTimeout(1500)
    expect(await page.evaluate(() => (window as unknown as { blocked: string[] }).blocked), path).toEqual([])
  }
})

test('unknown address shows a not-found page, not a silent redirect', async ({ page }) => {
  await page.goto('/no-such-page')
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/no-such-page')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
})

test('a page that fails to load offers a way out', async ({ page }) => {
  await page.route('**/assets/Track-*.js', (r) => r.abort())
  await page.goto('/track')
  await expect(page.getByRole('alert')).toContainText('Something went wrong')
  await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible()
})

test('each page describes itself', async ({ page }) => {
  const description = () => page.locator('meta[name="description"]').getAttribute('content')
  await page.goto('/')
  const home = await description()
  await page.goto('/pricing')
  await expect.poll(description).not.toBe(home)
})
