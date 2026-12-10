import { expect, test } from '@playwright/test'
import { PASSWORD, cleanup, sql, unique } from '../helpers'
import { book, signUp, stubExternal, twoUsers } from './util'

test.afterAll(cleanup)

test('deliver with code, track publicly, block, stay signed in, delete account', async ({ browser, baseURL, browserName, page: visitor }) => {
  const [customer, rider] = await twoUsers(browser, { viewport: { width: 390, height: 844 }, baseURL })
  const riderName = `Del${unique()} Rider`
  await signUp(rider, 'rider', riderName)
  await rider.getByRole('switch', { name: 'Go on duty' }).click()
  await rider.getByRole('button', { name: 'I agree, go on duty' }).click()
  await expect(rider.getByText('Customers can see you')).toBeVisible()
  const email = await signUp(customer, 'customer', 'Dee Customer')
  await book(customer)
  const otp = (await customer.getByTestId('otp').textContent())!
  const awb = (await customer.locator('#root').getByText(/^KP\d{10}$/).textContent())! // the print label, outside the app, carries it too

  // the receiver gets the code and the link by text, from the sender's own phone
  const sms = await customer.getByRole('link', { name: /Text the code to/ }).getAttribute('href')
  expect(sms).toMatch(/^sms:\+91\d{10}\?&body=/)
  expect(decodeURIComponent(sms!)).toContain(`Delivery code ${otp}`)
  expect(decodeURIComponent(sms!)).toContain(`/track/${awb}`)

  // the sender can share the tracking link and print a label that is the only thing on paper
  await customer.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (x: string) => { (window as unknown as { copied: string }).copied = x } }, configurable: true }) })
  await customer.getByRole('button', { name: 'Share tracking link' }).click()
  await expect.poll(() => customer.evaluate(() => (window as unknown as { copied?: string }).copied)).toContain(`/track/${awb}`)
  await customer.emulateMedia({ media: 'print' })
  await expect(customer.getByTestId('parcel-label')).toBeVisible()
  await expect(customer.getByTestId('parcel-label')).toContainText(awb)
  await expect(customer.getByRole('button', { name: 'Print parcel label' })).toBeHidden()
  await customer.emulateMedia({ media: 'screen' })
  await expect(customer.getByTestId('parcel-label')).toBeHidden()

  await customer.getByRole('link', { name: 'Find', exact: true }).click()
  await customer.getByRole('button', { name: `Connect: ${riderName}` }).click()
  await customer.getByRole('button', { name: 'Request pickup' }).click()
  await rider.getByRole('button', { name: 'Accept' }).click()
  await rider.getByRole('link', { name: /Adyar → Anna Nagar/ }).click()
  await rider.getByRole('button', { name: 'Mark picked up' }).click()
  await rider.getByRole('button', { name: 'Mark on the way' }).click()
  await expect(rider.getByRole('button', { name: 'Copy drop address' })).toBeVisible()
  await rider.getByLabel('Delivery code').fill(otp === '0000' ? '1111' : '0000')
  await rider.getByRole('button', { name: 'Mark delivered' }).click()
  await expect(rider.getByText('That code is not right.')).toBeVisible()
  await rider.getByLabel('Delivery code').fill(otp)
  await rider.getByRole('button', { name: 'Mark delivered' }).click()
  await expect(rider.getByRole('heading', { name: 'Delivered' })).toBeVisible()
  await expect(rider.getByText('Delivery complete')).toBeVisible()

  await stubExternal(visitor)
  await visitor.goto('/')
  await visitor.getByLabel('Tracking number').fill(awb)
  await visitor.getByRole('button', { name: 'Track' }).click()
  await expect(visitor.getByRole('heading', { name: 'Delivered' })).toBeVisible()
  await expect(visitor.getByTestId('track-progress')).toHaveAttribute('data-done', await visitor.getByTestId('track-progress').getAttribute('data-total') ?? '')
  // the tracking number copies in one tap, and the page says so
  if (browserName === 'chromium') await visitor.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await visitor.getByRole('button', { name: 'Copy tracking number' }).click()
  await expect(visitor.getByRole('button', { name: 'Tracking number copied' })).toBeVisible()
  if (browserName === 'chromium') expect(await visitor.evaluate(() => navigator.clipboard.readText())).toBe(awb)

  // the delivered parcel can be booked again, filled in but not sent
  await customer.goto('/app')
  await customer.getByRole('link', { name: /Adyar → Anna Nagar/ }).first().click()
  await customer.getByRole('link', { name: 'Book again' }).click()
  await expect(customer.getByRole('heading', { level: 1, name: 'Book a parcel' })).toBeVisible()
  await expect(customer.getByLabel('Pickup area')).toHaveValue('Adyar')
  await expect(customer.getByLabel('Drop area')).toHaveValue('Anna Nagar')

  // cancelling asks first: keeping it changes nothing, confirming cancels
  await customer.goto('/app')
  await customer.getByRole('link', { name: /Adyar → Anna Nagar/ }).first().click()
  await customer.getByRole('link', { name: 'Book again' }).click()
  await customer.getByRole('button', { name: 'Confirm booking' }).click()
  await customer.getByRole('button', { name: 'Cancel parcel' }).click()
  await customer.getByRole('button', { name: 'Keep it' }).click()
  await expect(customer.getByRole('heading', { name: 'Booked' })).toBeVisible()
  await customer.getByRole('button', { name: 'Cancel parcel' }).click()
  await customer.getByRole('button', { name: 'Yes, cancel it' }).click()
  await expect(customer.getByRole('heading', { name: 'Cancelled' })).toBeVisible()

  // a new booking can take the pickup from the last one
  await customer.goto('/app/book')
  await customer.getByRole('button', { name: 'Use my last pickup' }).click()
  await expect(customer.getByLabel('Pickup address')).not.toHaveValue('')

  // the rider's tally counts the parcel just delivered
  await rider.goto('/app')
  await expect(rider.getByText('Delivered by you')).toBeVisible()
  await expect(rider.getByText('1 parcel').first()).toBeVisible()
  await rider.goBack() // back on the parcel, where Block is

  // the sender can take their parcel list away
  await customer.goto('/app')
  const [file] = await Promise.all([customer.waitForEvent('download'), customer.getByRole('button', { name: 'Download my parcels (CSV)' }).click()])
  expect(file.suggestedFilename()).toBe('kadaisi-parcels.csv')

  await rider.getByRole('button', { name: 'Block' }).click()
  await rider.getByRole('button', { name: 'Confirm block' }).click()
  await customer.goto('/app/find')
  await expect(customer.getByRole('list', { name: 'Riders' })).toBeVisible()
  await expect(customer.getByText(riderName)).toHaveCount(0)

  await customer.reload()
  await expect(customer.getByRole('heading', { level: 1, name: 'Find riders' })).toBeVisible()
  await customer.goto('/app/profile')
  await customer.getByLabel('Type DELETE to confirm').fill('DELETE')
  await customer.getByRole('button', { name: 'Delete my account' }).click()
  await expect(customer).toHaveURL(/\/$/)
  expect(sql(`select count(*) from auth.users where email = '${email}'`)).toBe('0')
})

test('forgot password: emailed link sets a new password', async ({ page, request }) => {
  await stubExternal(page)
  const email = await signUp(page, 'customer', 'Fern Forgot')
  await page.evaluate(() => localStorage.clear())
  await page.goto('/forgot')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  let link = ''
  await expect.poll(async () => {
    const list = await (await request.get(`http://127.0.0.1:54324/api/v1/search?query=to:${email}`)).json()
    if (!list.messages?.length) return ''
    const msg = await (await request.get(`http://127.0.0.1:54324/api/v1/message/${list.messages[0].ID}`)).json()
    link = /href="([^"]*verify[^"]*)"/.exec(msg.HTML)?.[1].replaceAll('&amp;', '&') ?? ''
    return link
  }).toContain('verify')
  await page.goto(link)
  await page.getByLabel('New password').fill(`${PASSWORD}-new`)
  await page.getByRole('button', { name: 'Save password' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Good')
})

test('R-015: pressing Confirm twice books once', async ({ page }) => {
  await signUp(page, 'customer', 'Dana Double')
  await page.goto('/app/book')
  // an address of this run's own: another run against the same database must not be counted here
  const street = `${Date.now()} Twice Street`
  await page.getByLabel('Pickup address').fill(street)
  await page.getByLabel('Drop address').fill('34 Once Road')
  await page.getByLabel('Receiver name').fill('Receiver')
  await page.getByLabel('Receiver mobile').fill('9000000001')
  await page.route('**/rest/v1/rpc/create_shipment', async (r) => { await new Promise((ok) => setTimeout(ok, 700)); await r.continue() })
  const button = page.getByRole('button', { name: 'Confirm booking' })
  await button.click()
  await button.click({ force: true })
  await page.getByLabel('Receiver mobile').press('Enter')
  await expect(page.getByTestId('otp')).toBeVisible()
  expect(sql(`select count(*) from shipment_contacts where pickup_address = '${street}'`)).toBe('1')
})
