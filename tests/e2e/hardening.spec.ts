import AxeBuilder from '@axe-core/playwright'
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

test('home quick tools: switch from tracking to a price and back', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByLabel('Tracking number')).toBeVisible()
  await page.getByRole('radio', { name: 'Check price' }).click()
  const hero = page.getByRole('region', { name: 'Instant quote' }).first()
  await expect(hero.getByTestId('quote')).toContainText('₹')
  await page.getByRole('radio', { name: 'Track', exact: true }).click()
  await page.getByRole('button', { name: 'Track', exact: true }).click()
  await expect(page.getByText('A tracking number is KP followed by 10 digits.')).toBeVisible()
})

for (const [name, downlink, size] of [['slow', 3, 'small'], ['fast', 10, 'wide']] as const) {
  test(`a ${name} connection gets the ${size} film`, async ({ page }) => {
    await page.addInitScript((d) => Object.defineProperty(navigator, 'connection', { configurable: true, value: { downlink: d } }), downlink)
    const asked = page.waitForRequest((r) => r.url().endsWith('.mp4'))
    await page.goto('/')
    expect((await asked).url()).toContain(`-${size}.mp4`)
  })
}

test('light theme: chosen in the header, remembered, and accessible', async ({ page }) => {
  await stubExternal(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const site = page.locator('.site')
  const toggle = page.getByRole('button', { name: 'Light theme' })
  await expect(site).toHaveClass(/force-dark/)
  await toggle.click()
  await expect(site).toHaveClass(/force-light/)
  await page.reload()
  await expect(site).toHaveClass(/force-light/)
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  for (const path of ['/', '/services', '/pricing', '/support', '/contact', '/about', '/areas/adyar', '/services/house-shifting', '/no-such-page']) {
    await page.goto(path)
    await page.getByRole('heading', { level: 1 }).waitFor()
    await page.waitForTimeout(400)
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${path} ${v.id} ${v.nodes[0].target}`)).toEqual([])
  }
  await toggle.click()
  await expect(site).toHaveClass(/force-dark/)
})
