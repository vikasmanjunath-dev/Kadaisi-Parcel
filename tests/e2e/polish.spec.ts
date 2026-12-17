import { expect, test } from '@playwright/test'
import { signUp, stubExternal } from './util'

test.describe('public pages', () => {
  test('choosing a contact topic keeps what was typed, and a bad submit lands on the first problem', async ({ page }) => {
    await page.goto('/contact')
    await page.getByRole('button', { name: 'Send' }).click()
    await expect(page.getByLabel('Your name')).toBeFocused()
    await page.getByLabel('Your name').fill('Asha')
    await page.getByRole('link', { name: 'Careers' }).first().click()
    await expect(page.getByLabel('Your name')).toHaveValue('Asha')
    await expect(page.getByLabel('Topic', { exact: true })).toHaveValue('Careers')
  })

  test('the quote weight box can be emptied and takes decimals', async ({ page }) => {
    await page.goto('/pricing')
    const kg = page.getByLabel('Weight (kg, up to 30)')
    await kg.fill('')
    await kg.pressSequentially('0.5')
    await expect(kg).toHaveValue('0.5')
    await kg.fill('')
    await kg.blur()
    await expect(kg).toHaveValue('1')
  })

  test('site search finds T. Nagar by "t nagar" and a tracking number typed with spaces', async ({ page }) => {
    await page.goto('/about')
    await expect(page.getByRole('button', { name: 'Search the site' })).toBeVisible() // the page is live before the key is pressed
    await page.keyboard.press('/')
    const box = page.getByRole('combobox', { name: 'Search' })
    await box.fill('t nagar')
    await expect(page.getByRole('option', { name: /T\. Nagar/ }).first()).toBeVisible()
    await box.fill('kp 0000 000000')
    await expect(page.getByRole('option').first()).toHaveText(/Track KP0000000000/)
  })

  test('the vehicle picker moves with the arrow keys', async ({ page }) => {
    await page.goto('/partners')
    const radios = page.getByRole('radiogroup', { name: 'Your vehicle' }).getByRole('radio')
    await radios.first().focus()
    await page.keyboard.press('ArrowRight')
    await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'true')
    await expect(radios.nth(1)).toBeFocused()
  })

  test('a reset page with no active link says so', async ({ page }) => {
    await page.goto('/reset')
    await expect(page.getByText('This reset link is not active.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ask for a new one' })).toHaveAttribute('href', '/forgot')
  })

  test('the phone menu closes on Escape and when the current page is tapped', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/pricing')
    await page.getByRole('button', { name: 'Menu' }).click()
    await expect(page.locator('#menu')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('#menu')).toHaveCount(0)
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.locator('#menu a[aria-current="page"]').click()
    await expect(page.locator('#menu')).toHaveCount(0)
  })

  test('the skip link puts the cursor in the page', async ({ page }) => {
    await page.goto('/about')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(page.locator('#content')).toBeFocused()
  })
})

test('signed in: a photo can be added and removed, and map filters can be cleared', async ({ page }) => {
  await stubExternal(page)
  await signUp(page, 'customer', 'Polish Customer')
  await page.goto('/app/profile')
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
  await page.locator('input[type=file]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png })
  await expect(page.getByRole('button', { name: 'Remove' })).toBeVisible()
  await page.locator('input[type=file]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png }) // the same file again
  await page.getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByRole('button', { name: 'Remove' })).toHaveCount(0)

  await page.goto('/app/map')
  await expect(page.getByRole('status').filter({ hasText: 'riders active' })).toBeVisible()
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await page.getByRole('button', { name: 'bike' }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('button', { name: 'Filters, 1 on' })).toBeVisible()
  await page.getByRole('button', { name: 'Filters, 1 on' }).click()
  await page.getByRole('button', { name: 'Clear all' }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('button', { name: 'Filters', exact: true })).toBeVisible()
})

test('signed in: the profile warns before closing with unsaved changes, and only then', async ({ page }) => {
  await stubExternal(page)
  await signUp(page, 'customer', 'Polish Warn')
  await page.goto('/app/profile')
  await expect(page.getByLabel('Full name')).toHaveValue('Polish Warn')
  const asked: string[] = []
  page.on('dialog', (d) => { asked.push(d.type()); void d.dismiss() })
  // a clean form closes without a question
  const quiet = await page.context().newPage()
  await quiet.goto('/app/profile')
  await expect(quiet.getByLabel('Full name')).toHaveValue('Polish Warn')
  await quiet.close({ runBeforeUnload: true })
  expect(asked).toEqual([])
  // an edited one asks; saving makes it clean again
  await page.getByLabel('Full name').fill('Polish Changed')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Profile saved')).toBeVisible()
  const dirty = await page.context().newPage()
  dirty.on('dialog', (d) => { asked.push(d.type()); void d.dismiss() })
  await dirty.goto('/app/profile')
  await dirty.getByLabel('Full name').fill('Not saved yet')
  await dirty.close({ runBeforeUnload: true })
  await expect.poll(() => asked).toEqual(['beforeunload'])
  await page.close({ runBeforeUnload: true }) // saved earlier, so no new question
  expect(asked).toEqual(['beforeunload'])
})
