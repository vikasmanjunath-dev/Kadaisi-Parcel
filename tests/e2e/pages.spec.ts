import { expect, test } from '@playwright/test'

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
