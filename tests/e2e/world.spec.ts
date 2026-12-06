import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('3D world: travel, look around, reset, accessible', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('/world')
  const root = page.locator('[data-station]')
  await expect(root).toHaveAttribute('data-station', 'depot')
  await page.getByRole('button', { name: 'Next scene' }).click()
  await expect(root).toHaveAttribute('data-station', 'loading')
  await page.keyboard.press('ArrowDown')
  await expect(root).toHaveAttribute('data-station', 'road')
  await page.waitForTimeout(1200)
  await page.mouse.move(300, 250); await page.mouse.down(); await page.mouse.move(80, 260, { steps: 5 }); await page.mouse.up()
  await page.getByRole('button', { name: 'Reset view' }).click()
  await expect(page.getByRole('button', { name: 'Reset view' })).toHaveCount(0)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([])
  expect(errors).toEqual([])
})

test('3D world holds still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/world')
  await page.getByRole('button', { name: 'Next scene' }).click()
  await page.getByRole('button', { name: 'Next scene' }).click()
  await expect(page.locator('[data-station]')).toHaveAttribute('data-station', 'road') // a rainy scene
  await page.waitForTimeout(800)
  const canvas = page.getByTestId('world')
  const first = await canvas.screenshot()
  await page.waitForTimeout(600)
  expect((await canvas.screenshot()).equals(first)).toBe(true)
  expect(first.length, 'something was drawn').toBeGreaterThan(8000)
})

test('weather is off until switched on, and the choice is remembered', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const rain = page.getByRole('button', { name: 'Rain and light effects' })
  // a phone with a graphics chip shows the 3D road, weather switch included; without one it shows scene stills,
  // with no weather to switch
  await page.getByRole('heading', { level: 1 }).waitFor()
  if (await page.getByTestId('film-still').count()) await expect(rain).toHaveCount(0)
  else await expect(rain).toHaveAttribute('aria-pressed', 'false')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(rain).toHaveAttribute('aria-pressed', 'false')
  await rain.click()
  await page.reload()
  await expect(rain).toHaveAttribute('aria-pressed', 'true')
})


test('text stays still, and back to top returns to the start', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/pricing')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await expect(page.getByRole('button', { name: 'Back to top' })).toHaveCount(0)
  await page.mouse.move(900, 300)
  await page.evaluate(() => scrollTo({ top: 1600, behavior: 'instant' }))
  await page.getByRole('button', { name: 'Back to top' }).click()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  expect(await page.locator('main .glass').first().evaluate((e) => getComputedStyle(e).transform)).toBe('none')
})
