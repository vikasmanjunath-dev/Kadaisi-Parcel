import { expect, test } from '@playwright/test'
import { cleanup, unique } from '../helpers'
import { book, signUp, twoUsers } from './util'

test.afterAll(cleanup)

test('sign up, go live, see pin, request, accept, both connected', async ({ browser }, info) => {
  const [customer, rider] = await twoUsers(browser, info.project.use)
  const riderName = `Zed${unique()} Rider`
  await signUp(rider, 'rider', riderName)
  await signUp(customer, 'customer', 'Cara Customer')

  await expect(rider.getByRole('switch', { name: 'Go on duty' })).toHaveAttribute('aria-checked', 'false')
  await rider.getByRole('switch', { name: 'Go on duty' }).click()
  await rider.getByRole('button', { name: 'I agree, go on duty' }).click()
  await expect(rider.getByText('Customers can see you')).toBeVisible()

  await book(customer)
  await customer.getByRole('link', { name: 'Find a rider on the map' }).click()
  const pin = customer.getByRole('button', { name: riderName })
  await expect(pin).toBeVisible()
  await pin.focus()
  await customer.keyboard.press('Enter')
  const sheet = customer.getByRole('dialog', { name: riderName })
  await expect(sheet).toBeVisible()
  await expect(sheet).not.toContainText(/TN\d\dZZ/)
  await sheet.getByRole('button', { name: 'Request pickup' }).click()
  await expect(sheet.getByRole('button', { name: 'Requested' })).toBeVisible()

  await expect(rider.getByTestId('badge')).toContainText('1')
  await rider.getByRole('button', { name: 'Accept' }).click()
  await expect(rider.getByText('Connected', { exact: true })).toBeVisible()
  await expect(sheet.getByText('Connected', { exact: true })).toBeVisible()
  await sheet.getByRole('button', { name: 'Show contact details' }).click()
  await expect(sheet.getByRole('link', { name: /^9\d{9}$/ })).toBeVisible()

  await rider.screenshot({ path: `test-results/shots/${info.project.name}-rider.png` })
  await customer.screenshot({ path: `test-results/shots/${info.project.name}-customer.png` })
})
