import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { PASSWORD, cleanup, sql, unique } from '../helpers'
import { book, signUp, stubExternal, twoUsers } from './util'

test.afterAll(cleanup)

// how far a page can be pushed sideways: 0 on a phone that fits
const overflow = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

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
  await customer.setViewportSize({ width: 320, height: 640 }) // the smallest phones: code, text and copy still fit
  await expect.poll(() => overflow(customer)).toBeLessThanOrEqual(0) // once the page has slid in
  await customer.setViewportSize({ width: 390, height: 844 })

  // the sender can share the tracking link and print a label that is the only thing on paper
  await customer.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (x: string) => { (window as unknown as { copied: string }).copied = x } }, configurable: true }) })
  await customer.getByRole('button', { name: 'Share tracking link' }).click()
  await expect.poll(() => customer.evaluate(() => (window as unknown as { copied?: string }).copied)).toContain(`/track/${awb}`)
  // closing the share sheet is not a failure, and only the rider gets the address copy buttons
  await customer.evaluate(() => Object.defineProperty(navigator, 'share', { value: () => Promise.reject(new DOMException('closed', 'AbortError')), configurable: true }))
  await customer.getByRole('button', { name: 'Share tracking link' }).click()
  await customer.waitForTimeout(300)
  await expect(customer.getByText(/Could not share/)).toHaveCount(0)
  await expect(customer.getByRole('button', { name: 'Copy drop address' })).toHaveCount(0)
  await customer.emulateMedia({ media: 'print' })
  await expect(customer.getByTestId('parcel-label')).toBeVisible()
  await expect(customer.getByTestId('parcel-label')).toContainText(awb)
  await expect(customer.getByTestId('parcel-label')).not.toContainText(sms!.slice(7, 17)) // no receiver phone on the box
  await expect(customer.getByRole('button', { name: 'Print parcel label' })).toBeHidden()
  await customer.emulateMedia({ media: 'screen' })
  await expect(customer.getByTestId('parcel-label')).toBeHidden()
  const other = await customer.context().newPage() // a page without a label still prints
  await other.goto('/privacy')
  await other.emulateMedia({ media: 'print' })
  await expect(other.getByRole('heading', { level: 1 })).toBeVisible()
  await other.close()

  await customer.getByRole('link', { name: 'Find', exact: true }).click()
  await customer.getByRole('button', { name: `Connect: ${riderName}` }).click()
  await customer.getByRole('button', { name: 'Request pickup' }).click()
  await rider.getByRole('button', { name: 'Accept' }).click()
  await rider.getByRole('link', { name: /Adyar → Anna Nagar/ }).click()
  await rider.getByRole('button', { name: 'Mark picked up' }).click()
  await rider.getByRole('button', { name: 'Mark on the way' }).click()
  // the receiver, with no account, is reminded about the code and shown nobody's details
  await stubExternal(visitor)
  await visitor.goto(`/track/${awb}`)
  await expect(visitor.getByText('Keep the 4-digit code')).toBeVisible()
  await expect(visitor.getByRole('main')).not.toContainText(sms!.slice(7, 17))
  await visitor.waitForTimeout(500) // let fades finish before measuring contrast
  expect((await new AxeBuilder({ page: visitor }).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([])
  await expect(rider.getByRole('button', { name: 'Copy drop address' })).toBeVisible()
  await rider.getByLabel('Delivery code').fill(otp === '0000' ? '1111' : '0000')
  await rider.getByRole('button', { name: 'Mark delivered' }).click()
  await expect(rider.getByText('That code is not right.')).toBeVisible()
  await rider.getByLabel('Delivery code').fill(otp)
  await rider.getByRole('button', { name: 'Mark delivered' }).click()
  await expect(rider.getByRole('heading', { name: 'Delivered' })).toBeVisible()
  await expect(rider.getByText('Delivery complete')).toBeVisible()

  await visitor.goto('/')
  await visitor.getByLabel('Tracking number').fill(awb)
  await visitor.getByRole('button', { name: 'Track' }).click()
  await expect(visitor.getByRole('heading', { name: 'Delivered' })).toBeVisible()
  await expect(visitor.getByText('Keep the 4-digit code')).toHaveCount(0)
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
  await customer.getByLabel('Receiver name').fill('Second Receiver')
  await customer.getByRole('button', { name: 'Confirm booking' }).click()
  await expect(customer.getByText('Second Receiver').first()).toBeVisible()
  await customer.getByRole('button', { name: 'Cancel parcel' }).click()
  await customer.getByRole('button', { name: 'Keep it' }).click()
  await expect(customer.getByRole('heading', { name: 'Booked' })).toBeVisible()
  // the keyboard is back on the button it came from, and Escape says no as well
  await expect(customer.getByRole('button', { name: 'Cancel parcel' })).toBeFocused()
  await customer.getByRole('button', { name: 'Cancel parcel' }).click()
  await expect(customer.getByRole('button', { name: 'Keep it' })).toHaveAccessibleDescription(/cannot be undone/)
  await customer.keyboard.press('Escape')
  await expect(customer.getByRole('button', { name: 'Cancel parcel' })).toBeFocused()
  await customer.getByRole('button', { name: 'Cancel parcel' }).click()
  await customer.getByRole('button', { name: 'Yes, cancel it' }).click()
  await expect(customer.getByRole('heading', { name: 'Cancelled' })).toBeVisible()
  // back to the earlier parcel: while its details load, nothing of the newer one is on show
  await customer.route('**/rest/v1/shipment_contacts*', async (r) => { await new Promise((ok) => setTimeout(ok, 2000)); await r.continue() })
  await customer.goBack()
  await expect(customer.getByRole('heading', { name: 'Delivered' })).toBeVisible()
  expect.soft(await customer.getByText('Second Receiver').count()).toBe(0)
  expect.soft(await customer.getByRole('link', { name: 'Book again' }).count()).toBe(0) // offered only once it can be filled in
  await expect(customer.getByRole('link', { name: 'Book again' })).toBeVisible()
  await customer.unroute('**/rest/v1/shipment_contacts*')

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
  const csv = readFileSync(await file.path(), 'utf8')
  expect(csv).toContain('"Delivered"')
  expect(csv).toContain('"Cancelled"')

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

test('R-015: a database without the retry key still takes the booking', async ({ page }) => {
  await signUp(page, 'customer', 'Olga Old')
  await page.goto('/app/book')
  await page.getByLabel('Pickup address').fill('12 Older Street')
  await page.getByLabel('Drop address').fill('34 Older Road')
  await page.getByLabel('Receiver name').fill('Receiver')
  await page.getByLabel('Receiver mobile').fill('9000000001')
  // what a database that has not been migrated answers to the key it does not know
  let refused = 0
  await page.route('**/rest/v1/rpc/create_shipment', (r) => {
    if (!r.request().postData()?.includes('request_key')) return r.continue()
    refused++
    return r.fulfill({ status: 404, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function public.create_shipment in the schema cache' }) })
  })
  await page.getByRole('button', { name: 'Confirm booking' }).click()
  await expect(page.getByTestId('otp')).toBeVisible()
  expect(refused).toBe(1)
})

test('T-060: a long parcel list stays reachable, searchable and complete in the file', async ({ page }) => {
  const name = `Many ${Date.now()}`
  await signUp(page, 'customer', name)
  const base = Math.floor(Math.random() * 8_000_000_000) + 1_000_000_000
  sql(`insert into shipments (awb, customer_id, pickup_area, pickup_lat, pickup_lng, drop_area, drop_lat, drop_lng, weight_kg, service, price_paise)
    select 'KP' || (${base} + i), p.id, 'Adyar', 13.0012, 80.2565, 'Porur', 13.0382, 80.1565, 1, 'same_day', 10000 from profiles p, generate_series(1, 205) i where p.full_name = '${name}'`)
  await page.goto('/app')
  const rows = page.getByRole('link', { name: /Adyar → Porur/ })
  await expect(rows).toHaveCount(20)
  await page.getByRole('button', { name: 'Show more (20 of 200)' }).click()
  await expect(rows).toHaveCount(40)
  await expect(page.getByText('newest 200 parcels')).toBeVisible()
  await page.getByLabel('Find a parcel').fill('no such parcel')
  await expect(page.getByText('Nothing matches')).toBeVisible()
  await page.setViewportSize({ width: 320, height: 640 })
  await expect.poll(() => overflow(page)).toBeLessThanOrEqual(0)
  // a file that cannot be made says so, and the next try works
  await page.route('**/rest/v1/shipments?*', (r) => r.abort())
  const button = page.getByRole('button', { name: 'Download my parcels (CSV)' })
  await button.click()
  await expect(page.getByText('Could not make the file')).toBeVisible({ timeout: 30_000 }) // the client retries a failed read for 7 s first
  await page.unroute('**/rest/v1/shipments?*')
  const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
  expect(readFileSync(await file.path(), 'utf8').split('\r\n')).toHaveLength(206)
})

test('R-015: the retry key stays with the same details and changes with them', async ({ page }) => {
  await signUp(page, 'customer', 'Kay Key')
  await page.goto('/app/book')
  await page.getByLabel('Pickup address').fill('12 Key Street')
  await page.getByLabel('Drop address').fill('34 Key Road')
  await page.getByLabel('Receiver name').fill('Receiver')
  await page.getByLabel('Receiver mobile').fill('9000000001')
  // every try is lost on the way, so the form stays and the sender presses again
  const keys: string[] = []
  await page.route('**/rest/v1/rpc/create_shipment', (r) => { keys.push(JSON.parse(r.request().postData()!).request_key); return r.abort() })
  const button = page.getByRole('button', { name: 'Confirm booking' })
  for (const [drop, tries] of [['34 Key Road', 1], ['34 Key Road', 2], ['35 Key Road', 3]] as const) {
    await page.getByLabel('Drop address').fill(drop)
    await button.click()
    await expect.poll(() => keys.length).toBe(tries)
    await expect(button).toBeEnabled()
  }
  expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/)
  expect(keys[1]).toBe(keys[0])
  expect(keys[2]).not.toBe(keys[0])
})
