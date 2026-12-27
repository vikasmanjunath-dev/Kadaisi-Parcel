import { expect, type Browser, type Page } from '@playwright/test'
import { PASSWORD, unique } from '../helpers'

export async function stubExternal(page: Page) {
  // map tiles are the only third-party request; keep tests offline and deterministic
  await page.route('**/tile.openstreetmap.org/**', (r) => r.abort())
}

export async function signUp(page: Page, role: 'customer' | 'rider', name: string) {
  await page.goto('/signup')
  if (role === 'rider') await page.getByRole('radio', { name: 'I deliver' }).click()
  await page.getByLabel('Full name').fill(name)
  await page.getByLabel('Mobile number').fill(`9${String(Math.random()).slice(2, 11)}`)
  if (role === 'rider') await page.getByLabel('Vehicle registration').fill(`TN${String(Math.random()).slice(2, 4)}ZZ${String(Math.random()).slice(2, 6)}`)
  const email = `t-${unique()}@example.test`
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Good')
  return email
}

export async function book(page: Page) {
  await page.goto('/app/book')
  await page.getByLabel('Pickup address').fill('12 Test Street')
  await page.getByLabel('Drop address').fill('34 Sample Road')
  await page.getByLabel('Receiver name').fill('Receiver')
  await page.getByLabel('Receiver mobile').fill('9000000001')
  await page.getByRole('button', { name: 'Confirm booking' }).click()
  await expect(page.getByTestId('otp')).toBeVisible()
}

export async function twoUsers(browser: Browser, use: { viewport?: { width: number; height: number } | null; colorScheme?: 'light' | 'dark' | 'no-preference' | null; baseURL?: string }) {
  const make = async () => {
    const context = await browser.newContext({ viewport: use.viewport, colorScheme: use.colorScheme, baseURL: use.baseURL, serviceWorkers: 'block', permissions: ['geolocation'], geolocation: { latitude: 13.0021, longitude: 80.2561 } })
    const page = await context.newPage()
    await stubExternal(page)
    return page
  }
  return [await make(), await make()] as const
}

/** The older film backdrop, which phones and computers without a graphics chip still get: these tests are
 * about it, so the 3D road is switched off unless a test switches it on itself. */
export const filmBackdrop = (page: Page) => page.addInitScript(() => { if (!localStorage.getItem('kp-road')) localStorage.setItem('kp-road', 'off') })
