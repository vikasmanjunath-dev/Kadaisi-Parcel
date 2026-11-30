import { expect, test } from '@playwright/test'
import { cleanup, sql } from '../helpers'
import { signUp, stubExternal } from './util'

test.afterAll(cleanup)

const modes = [
  { name: 'light', colorScheme: 'light', reducedMotion: 'no-preference' },
  { name: 'dark', colorScheme: 'dark', reducedMotion: 'no-preference' },
  { name: 'reduced', colorScheme: 'light', reducedMotion: 'reduce' },
] as const

for (const m of modes) {
  test(`screens, ${m.name}`, async ({ page }) => {
    sql("delete from presence where user_id::text not like '00000000-%'")
    await stubExternal(page)
    await page.route('**/media/*.mp4', (r) => r.abort()) // the poster stands in for the film
    await page.clock.setFixedTime(new Date('2026-11-29T10:00:00+05:30'))
    await page.emulateMedia({ colorScheme: m.colorScheme, reducedMotion: m.reducedMotion })
    const snap = async (name: string, path?: string) => {
      if (path) await page.goto(path)
      await page.getByRole('heading', { level: 1 }).waitFor()
      await page.waitForTimeout(900)
      await expect(page).toHaveScreenshot(`${name}-${m.name}.png`, { mask: [page.getByLabel('Mobile number'), page.getByText(/@example\.test/), page.getByText(/^TN\d\dZZ/)] })
    }
    await snap('landing', '/')
    await snap('track', '/track')
    await snap('login', '/login')
    await snap('signup', '/signup')
    await snap('forgot', '/forgot')
    await snap('design', '/design')
    await signUp(page, 'customer', 'Vera Visual')
    await page.waitForTimeout(3500) // toast and counters settle
    await snap('dashboard', '/app')
    await snap('book', '/app/book')
    await snap('profile', '/app/profile')
    await snap('map', '/app/map')
    await page.getByRole('link', { name: 'Find', exact: true }).click()
    await expect(page.getByRole('list', { name: 'Riders' })).toBeVisible()
    await snap('find')
  })
}
