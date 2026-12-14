import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { cleanup, unique } from '../helpers'
import { book, signUp, stubExternal, twoUsers } from './util'

test.use({ contextOptions: { reducedMotion: 'reduce' } })
test.afterAll(cleanup)

async function audit(page: Page, name: string) {
  await page.waitForTimeout(500) // let fades finish before measuring contrast
  const { violations } = await new AxeBuilder({ page }).analyze()
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${name}: ${v.id} -> ${v.nodes.slice(0, 4).map((n) => n.target.join(' ')).join(' | ')}`)
  expect.soft(bad).toEqual([])
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`public pages, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await stubExternal(page)
    for (const path of ['/', '/track', '/track/KP0000000000', '/login', '/signup', '/forgot', '/reset', '/design', '/services', '/pricing', '/areas', '/riders', '/business', '/about', '/support', '/prohibited-items', '/privacy', '/terms', '/safety', '/solutions', '/partners', '/contact', '/careers', '/guides', '/guides/pack-a-parcel', '/services/same-day', '/services/house-shifting', '/areas/adyar', '/cancellation', '/cookies', '/standards', '/how-it-works', '/sitemap']) {
      await page.goto(path)
      await page.getByRole('heading', { level: 1 }).waitFor()
      await audit(page, path)
    }
  })

  test(`signed-in pages, ${colorScheme}`, async ({ browser, baseURL }) => {
    const [customer, rider] = await twoUsers(browser, { viewport: { width: 390, height: 844 }, colorScheme, baseURL })
    await signUp(rider, 'rider', `Ria${unique()} Rider`)
    await signUp(customer, 'customer', 'Cara Customer')
    for (const p of [customer, rider]) await p.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await audit(customer, 'customer dashboard')
    await book(customer)
    await audit(customer, 'shipment')
    await customer.getByRole('button', { name: 'Cancel parcel' }).click()
    await audit(customer, 'cancel question')
    await customer.keyboard.press('Escape')
    for (const path of ['/app', '/app/find', '/app/map', '/app/profile', '/app/book']) {
      await customer.goto(path); await customer.getByRole('heading', { level: 1 }).waitFor(); await audit(customer, `customer ${path}`)
      await rider.goto(path === '/app/book' ? '/app' : path); await rider.getByRole('heading', { level: 1 }).waitFor(); await audit(rider, `rider ${path}`)
    }
  })
}

test('keyboard-only map flow', async ({ browser, baseURL }) => {
  const [customer, rider] = await twoUsers(browser, { viewport: { width: 390, height: 844 }, baseURL })
  const riderName = `Kay${unique()} Rider`
  await signUp(rider, 'rider', riderName)
  await rider.getByRole('switch', { name: 'Go on duty' }).press('Space')
  await rider.getByRole('button', { name: 'I agree, go on duty' }).press('Enter')
  await expect(rider.getByText('Customers can see you')).toBeVisible()
  await signUp(customer, 'customer', 'Key Customer')
  await book(customer)
  await customer.goto('/app/map')
  const pin = customer.getByRole('button', { name: riderName })
  await expect(pin).toBeVisible()
  const tabTo = async (name: string) => {
    for (let i = 0; i < 80; i++) {
      await customer.keyboard.press('Tab')
      const label = await customer.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '')
      if (label === name) return
    }
    throw new Error(`could not Tab to ${name}`)
  }
  await tabTo(riderName)
  await customer.keyboard.press('Enter')
  await expect(customer.getByRole('dialog', { name: riderName })).toBeVisible()
  await audit(customer, 'map sheet')
  await customer.keyboard.press('Escape')
  await expect(customer.getByRole('dialog')).toHaveCount(0)
  await expect(pin).toBeFocused()
  await customer.keyboard.press('Enter')
  await tabTo('Request pickup')
  await customer.keyboard.press('Enter')
  await expect(customer.getByRole('button', { name: 'Requested', exact: true })).toBeVisible()
  await customer.keyboard.press('Escape')
  await tabTo('List view')
  await customer.keyboard.press('Enter')
  await expect(customer.getByRole('dialog', { name: 'Active riders' })).toContainText(riderName)
})

test('home page with motion on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await stubExternal(page)
  await page.goto('/')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await audit(page, 'home at top')
  await page.evaluate(() => {
    const el = document.getElementById('handover')!
    window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + 0.7 * (el.offsetHeight - innerHeight), behavior: 'instant' })
  })
  await audit(page, 'home in a scene')
})
