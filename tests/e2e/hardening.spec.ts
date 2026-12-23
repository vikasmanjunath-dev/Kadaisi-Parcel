import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { filmBackdrop, stubExternal } from './util'

test.beforeEach(({ page }) => filmBackdrop(page))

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

test('B-004: unusual tracking input stays inside the tracking address', async ({ page }) => {
  await page.goto('/track')
  await page.getByLabel('Tracking number').fill('ab?c#d')
  await page.getByRole('button', { name: 'Track' }).click()
  await expect(page.getByText('A tracking number is KP followed by 10 digits.')).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/track')
  // the same text arriving in the address is read as a number, not as a query or a fragment; a number that cannot exist is
  // answered at once, with no lookup sent (a NUL character would make the database refuse it as an error)
  const lookups: string[] = []
  page.on('request', (r) => { if (r.url().includes('/rpc/track')) lookups.push(r.url()) })
  for (const bad of ['AB%3FC%23D', '%00']) {
    await page.goto(`/track/${bad}`)
    await expect(page.getByText('Not found')).toBeVisible()
    const url = new URL(page.url())
    expect([url.pathname, url.search, url.hash]).toEqual([`/track/${bad}`, '', ''])
  }
  expect(lookups).toEqual([])
})

for (const [name, downlink, size] of [['slow', 3, 'small'], ['fast', 10, 'wide']] as const) {
  test(`a ${name} connection gets the ${size} film`, async ({ page }) => {
    await page.addInitScript((d) => Object.defineProperty(navigator, 'connection', { configurable: true, value: { downlink: d } }), downlink)
    const asked = page.waitForRequest((r) => r.url().endsWith('.mp4'))
    await page.goto('/')
    expect((await asked).url()).toContain(`-${size}.mp4`)
  })
}

test('theme switch: system, light, dark; remembered; light pages accessible', async ({ page }) => {
  await stubExternal(page)
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
  await page.goto('/')
  const site = page.locator('.site')
  const toggle = page.getByRole('button', { name: /^Theme:/ })
  await expect(toggle).toHaveAccessibleName('Theme: System')
  await expect(site).toHaveClass(/force-dark/)
  await toggle.click()
  await expect(site).toHaveClass(/force-light/)
  await page.reload()
  await expect(site).toHaveClass(/force-light/)
  await expect(toggle).toHaveAccessibleName('Theme: Light')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#F2F2F7')
  for (const path of ['/', '/services', '/pricing', '/support', '/contact', '/about', '/areas/adyar', '/services/house-shifting', '/no-such-page']) {
    await page.goto(path)
    await page.getByRole('heading', { level: 1 }).waitFor()
    await page.waitForTimeout(400)
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${path} ${v.id} ${v.nodes[0].target}`)).toEqual([])
  }
  await toggle.click()
  await expect(site).toHaveClass(/force-dark/)
  await toggle.click() // back to following the device
  await expect(toggle).toHaveAccessibleName('Theme: System')
})

test('theme System follows the device as it changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
  await page.goto('/')
  await expect(page.locator('.site')).toHaveClass(/force-dark/)
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('.site')).toHaveClass(/force-light/)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#F2F2F7')
})

test('B-007: keyboard focus is never hidden under the pinned film on a phone', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('heading', { level: 1 }).waitFor()
  let checked = 0
  for (let i = 0; i < 45; i++) {
    await page.keyboard.press(i < 30 ? 'Tab' : 'Shift+Tab')
    // how far the focused control is from the nearest cover; engines scroll a moment after focusing
    const measure = () => page.evaluate(() => {
      const e = document.activeElement
      if (!e?.closest('main')) return null
      const r = e.getBoundingClientRect()
      // the cover above: the film band under the header, or, when the picture lies behind the page (stills, road), the header
      const stage = document.querySelector('[data-testid=film-stage]')!
      const film = (+getComputedStyle(stage).zIndex < 0 ? document.querySelector('header')! : stage).getBoundingClientRect()
      const bar = document.querySelector('[data-testid=film-controls]')!.getBoundingClientRect()
      return Math.min(r.top - film.bottom, bar.top - r.bottom)
    })
    if (await measure() === null) continue
    checked++
    await expect.poll(measure, { message: `step ${i}`, timeout: 8000 }).toBeGreaterThanOrEqual(-1)
  }
  expect(checked).toBeGreaterThan(browserName === 'webkit' ? 10 : 20)
})

test('B-008: film buttons stay off the home panel on a phone on its side', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  const panel = (await page.locator('#home .glass').first().boundingBox())!
  const bar = (await page.getByTestId('film-controls').boundingBox())!
  expect(bar.x + bar.width).toBeLessThanOrEqual(panel.x)
})

// B-031: 440 to 502 px cut the wordmark once "Sign up" appeared
for (const width of [320, 360, 390, 430, 440, 480, 511, 512, 768, 1024, 1280]) {
  test(`B-006: header items do not collide at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await page.getByRole('heading', { level: 1 }).waitFor()
    const boxes = await page.locator('header > div > *:visible').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => [r.left, r.right]))
    for (let i = 1; i < boxes.length; i++) expect(boxes[i][0]).toBeGreaterThanOrEqual(boxes[i - 1][1] - 1)
    expect(boxes.at(-1)![1]).toBeLessThanOrEqual(width)
    expect(await page.locator('header a span.truncate').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0)
  })
}

test('without JavaScript the page says what the service is, with no dead-end links', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/services')
  await expect(page.getByRole('heading', { level: 1, name: 'Kadaisi Parcel' })).toHaveCSS('font-size', '28px')
  // getByText skips everything inside noscript, so the paragraph is taken by its place
  const note = page.locator('noscript p').last()
  await expect(note).toBeVisible()
  await expect(note).toContainText('needs JavaScript')
  await expect(page.getByRole('link')).toHaveCount(0)
  await context.close()
})
