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

test('weather can be switched off and the choice is remembered', async ({ page }) => {
  await page.goto('/')
  const rain = page.getByRole('button', { name: 'Rain and light effects' })
  await expect(rain).toHaveAttribute('aria-pressed', 'true')
  await rain.click()
  await page.reload()
  await expect(rain).toHaveAttribute('aria-pressed', 'false')
})

for (const [name, width, reducedMotion, moves] of [['desktop', 1440, 'no-preference', true], ['phone', 390, 'no-preference', false], ['reduced motion', 1440, 'reduce', false]] as const) {
  test(`website text follows the film camera: ${name} ${moves ? 'yes' : 'no'}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion })
    await page.goto('/')
    if (reducedMotion === 'no-preference') await expect(page.getByTestId('film')).toHaveAttribute('src', /^blob:/)
    await page.mouse.move(20, 200)
    const posed = () => page.locator('.site main .glass').evaluateAll((els) => els.filter((e) => (e as HTMLElement).style.getPropertyValue('--film-x') !== '').length)
    if (moves) await expect.poll(posed).toBeGreaterThan(0)
    else { await page.waitForTimeout(1200); expect(await posed()).toBe(0) }
  })
}
