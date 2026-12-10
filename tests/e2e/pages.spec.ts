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
