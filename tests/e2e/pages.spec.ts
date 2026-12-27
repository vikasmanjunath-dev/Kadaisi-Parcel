import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('how it works explains every step and the code', async ({ page }) => {
  await page.goto('/how-it-works')
  await expect(page.getByRole('heading', { level: 1, name: 'How it works' })).toBeVisible()
  for (const s of ['Booked', 'Rider assigned', 'Picked up', 'On the way', 'Delivered']) await expect(page.getByRole('heading', { name: s })).toBeVisible()
  await expect(page.getByText('Five wrong tries lock it.')).toBeVisible()
})

test('sitemap links to the main pages, and the footer reaches it', async ({ page }) => {
  await page.goto('/sitemap')
  for (const name of ['How it works', 'Track a parcel', 'Support & FAQ', 'Privacy']) await expect(page.getByRole('main').getByRole('link', { name, exact: true }).first()).toBeVisible()
  await page.goto('/about')
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible() // until the page arrives, the footer is still moving down
  await page.getByRole('contentinfo').getByRole('link', { name: 'Sitemap', exact: true }).click()
  await expect(page).toHaveURL(/\/sitemap$/)
})

test('support search finds answers and says when there are none', async ({ page }) => {
  await page.goto('/support')
  const box = page.getByLabel('What do you need to know?')
  await box.fill('cancel')
  await expect(page.getByText(/\d+ answers? found/)).toBeVisible()
  await expect(page.getByRole('main').getByText('Can I cancel?').first()).toBeVisible()
  await box.fill('zzzzqq')
  await expect(page.getByText('Nothing matches.')).toBeVisible()
})

test('pricing works a fare out and services compare the speeds', async ({ page }) => {
  await page.goto('/pricing')
  await expect(page.getByRole('heading', { name: 'A fare, worked out' })).toBeVisible()
  await expect(page.getByText('Fare, to the nearest rupee')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Pricing questions' })).toBeVisible()
  await page.goto('/services')
  await expect(page.getByRole('heading', { name: 'Choose a speed' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^Rush: / })).toBeVisible()
})

test('a missing page offers a way on, and tracking explains the number', async ({ page }) => {
  await page.goto('/no-such-page')
  await expect(page.getByRole('heading', { name: 'Pages people look for' })).toBeVisible()
  await page.getByRole('main').getByRole('link', { name: 'Pricing' }).click()
  await expect(page).toHaveURL(/\/pricing$/)
  await page.goto('/track')
  await expect(page.getByText('KP followed by 10 digits.')).toBeVisible()
})

test('support describes its answers for search engines', async ({ page }) => {
  await page.goto('/support')
  await expect.poll(async () => {
    const all = await page.locator('script[type="application/ld+json"]').allTextContents()
    return all.map((text) => JSON.parse(text)['@type'])
  }).toContain('FAQPage')
})

test('the late or damaged guide is honest about cover, and areas explain the rules', async ({ page }) => {
  await page.goto('/guides/late-or-damaged')
  await expect(page.getByText('No insurance cover is offered at present', { exact: false })).toBeVisible()
  await page.goto('/areas')
  await expect(page.getByRole('heading', { name: 'How the service area works' })).toBeVisible()
})

test('content still shows when the animation file fails to load', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/assets/motion-features-*.js', (r) => r.abort())
  await page.goto('/services')
  const panel = page.locator('main [data-appear]').first()
  await expect(panel).toContainText('We suggest')
  await expect.poll(() => panel.evaluate((e) => getComputedStyle(e).opacity)).toBe('1')
  expect(errors).toEqual([])
})

test('search opens from the header and Ctrl K, takes a page name or a tracking number, and closes with Esc', async ({ page }) => {
  await page.goto('/about')
  await page.getByRole('button', { name: 'Search the site' }).click()
  const box = page.getByRole('dialog', { name: 'Search the site' })
  await expect(box.getByRole('combobox')).toBeFocused()
  await box.getByRole('combobox').fill('price')
  await box.evaluate((e) => Promise.all(e.getAnimations().map((x) => x.finished))) // axe misreads colours mid-fade
  const serious = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
  expect(serious.map((v) => v.id)).toEqual([]) // the open palette is readable and labelled
  await expect(box.getByRole('option').first()).toContainText('Pricing')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/pricing$/)
  await expect(box).toBeHidden()
  await page.keyboard.press('Control+k')
  await box.getByRole('combobox').fill('KP0000000001')
  await expect(box.getByRole('option').first()).toHaveText(/Track KP0000000001/)
  await page.keyboard.press('Escape')
  await expect(box).toBeHidden()
  await expect(page.locator('dialog')).toHaveCount(0) // unmounted, so the next key starts a fresh search
  await page.keyboard.press('/')
  await expect(box).toBeVisible()
})

test('at 320 px the header title stays clear of the buttons beside it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/about')
  const title = page.getByRole('banner').getByRole('link', { name: 'Kadaisi Parcel' })
  const theme = page.getByRole('banner').getByRole('button', { name: /^Theme/ })
  const [a, b] = [await title.boundingBox(), await theme.boundingBox()]
  expect(a && b && a.x + a.width <= b.x).toBe(true)
  expect(await title.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true)
  expect((b?.width ?? 0) >= 36).toBe(true)
})

test('an error in the browser is reported once, without the query string', async ({ page }) => {
  const sent: { message: string; path: string }[] = []
  await page.route('**/rest/v1/rpc/log_client_error', (route) => { sent.push(route.request().postDataJSON()); return route.fulfill({ status: 204 }) })
  await page.goto('/about?ref=secret')
  await page.getByRole('heading', { level: 1 }).waitFor()
  for (let i = 0; i < 2; i++) await page.evaluate(() => { setTimeout(() => { throw new Error('boom-test') }) })
  await expect.poll(() => sent.length).toBe(1)
  expect(sent[0]).toMatchObject({ message: 'Error: boom-test', path: '/about' })
})

test('contact puts the form before the other links', async ({ page }) => {
  await page.goto('/contact')
  const form = await page.locator('main form').boundingBox()
  for (const name of ['Read the answers first', 'Track a parcel']) {
    const link = await page.locator('main').getByRole('link', { name }).boundingBox()
    expect(link!.y).toBeGreaterThan(form!.y + form!.height)
  }
})

test('inner pages point to two other pages and carry no film button', async ({ page }) => {
  await page.goto('/services')
  const more = page.getByRole('region', { name: 'Keep exploring' })
  await expect(more.getByRole('link')).toHaveCount(2)
  await expect(more.locator('a[href="/services"]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Watch the film' })).toHaveCount(0)
})

test('about names the planned services in a list, not as cards', async ({ page }) => {
  await page.goto('/about')
  const next = page.getByRole('region', { name: 'What we plan next' })
  await expect(next.locator('a[href="/services/house-shifting"]')).toBeVisible()
  await expect(next).not.toContainText('Know more')
})

test('tracking keeps a way to pricing and support in its header', async ({ page }) => {
  await page.goto('/track')
  const nav = page.getByRole('navigation', { name: 'Site' })
  for (const name of ['Pricing', 'Support']) await expect(nav.getByRole('link', { name })).toBeVisible()
})

test.describe('phone home', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test('the film button never sits on a control', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('main a').first()).toBeVisible()
    const height = await page.evaluate(() => document.documentElement.scrollHeight)
    expect(height).toBeGreaterThan(1600) // enough to scroll: otherwise this proves nothing
    let shown = 0
    for (let y = 0; y < height; y += 300) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
      await expect.poll(() => page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=film-controls] > *')).filter((b) => getComputedStyle(b).visibility === 'visible').some((b) => {
        const o = b.getBoundingClientRect()
        return Array.from(document.querySelectorAll('main :is(a, button, input, select)')).some((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > o.left && r.left < o.right && r.bottom > o.top && r.top < o.bottom })
      })), `control under the film button at ${y}px`).toBe(false)
      if (await page.getByRole('button', { name: 'Watch the film' }).isVisible()) shown++
    }
    expect(shown, 'positions where the button was on screen').toBeGreaterThan(0)
  })
})

test('account and tracking pages have a skip link; account pages keep out of search results', async ({ page }) => {
  for (const path of ['/login', '/signup', '/forgot', '/reset']) {
    await page.goto(path)
    await expect(page.locator('a[href="#content"]')).toHaveText('Skip to content')
    await expect(page.locator('main#content')).toHaveCount(1)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Kadaisi Parcel/)
  }
  await page.goto('/track')
  await expect(page.locator('a[href="#content"]')).toHaveCount(1)
})

test('fields and buttons keep an edge in forced colours', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/contact')
  await page.locator('h1').waitFor()
  for (const control of await page.locator('main input:visible, main select:visible, main textarea:visible, main button:visible').all())
    await expect(control).not.toHaveCSS('border-style', 'none')
})
