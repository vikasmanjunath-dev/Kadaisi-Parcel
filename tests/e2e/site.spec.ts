import { expect, test } from '@playwright/test'
import { sql } from '../helpers'
import { stubExternal } from './util'

for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
  test(`every public link works and nothing overflows at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await stubExternal(page)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/')
    await page.locator('footer a').first().waitFor()
    const links = await page.locator('footer a').evaluateAll((a) => a.map((x) => x.getAttribute('href')!))
    expect(new Set(links).size).toBeGreaterThanOrEqual(12)
    for (const href of new Set(links)) {
      await page.goto(href)
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
      expect(new URL(page.url()).pathname, href).toBe(href.split('?')[0])
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${href} overflows`).toBeLessThanOrEqual(0)
    }
    expect(errors).toEqual([])
  })
}

test('every internal page reachable from the site renders', async ({ page }) => {
  test.setTimeout(180_000)
  await stubExternal(page)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const queue = ['/', '/services', '/areas', '/guides']
  const seen = new Set(queue)
  for (let i = 0; i < queue.length; i++) {
    await page.goto(queue[i])
    await expect(page.getByRole('heading', { level: 1 }), queue[i]).toHaveCount(1)
    expect(new URL(page.url()).pathname, 'no redirect').toBe(queue[i])
    for (const href of await page.locator('a[href^="/"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')!))) {
      const path = href.split(/[?#]/)[0]
      if (!seen.has(path) && !path.startsWith('/app')) { seen.add(path); queue.push(path) }
    }
  }
  expect(queue.length).toBeGreaterThanOrEqual(60)
  expect(errors).toEqual([])
})

test('planned services take enquiries and cannot be booked', async ({ page }) => {
  await page.goto('/services/house-shifting')
  await expect(page.getByText('Not available to book yet.')).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'Book now' })).toHaveCount(0)
  await expect(page.getByRole('main')).not.toContainText('₹')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText('Enter your name.')).toBeVisible()
  await page.getByLabel('Your name').fill('Test Visitor')
  const phone = `8${String(Date.now()).slice(-9)}`
  await page.getByLabel('Mobile number').fill(phone)
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText('Message received')).toBeVisible()
  expect(sql(`select topic from enquiries where phone = '${phone}'`)).toBe('Packers and movers')
  sql(`delete from enquiries where phone = '${phone}'`)
  await page.goto('/services/same-day')
  await expect(page.getByRole('link', { name: 'Book now' })).toBeVisible()
})

test('menu, quote and film persist across pages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const film = page.getByTestId('film')
  await expect(film).toHaveAttribute('src', /^blob:/)
  await film.evaluate((v: HTMLVideoElement) => { v.dataset.same = '1' })
  const before = await page.getByTestId('quote').textContent()
  await page.getByLabel('Weight (kg, up to 30)').fill('10')
  await expect(page.getByTestId('quote')).not.toHaveText(before!)
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('navigation', { name: 'Site menu' }).getByRole('link', { name: 'Pricing' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pricing' })).toBeVisible()
  await expect(film).toHaveAttribute('data-same', '1') // not remounted
})

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`film fills the screen and each section shows its own moment at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    const film = page.getByTestId('film')
    await expect(film).toHaveAttribute('src', /^blob:/)
    const stage = page.getByTestId('film-3d')
    await expect(stage).toBeVisible()
    expect(await stage.boundingBox()).toMatchObject({ x: 0, y: 0, height: viewport.height }) // edge to edge
    await expect(film).toHaveAttribute('class', /opacity-0/) // only the 3D picture is on screen
    const time = () => film.evaluate((v: HTMLVideoElement) => v.currentTime)
    const marks = await page.locator('[data-film]').evaluateAll((els) => els.map((e) => ({ at: Math.max(0, e.getBoundingClientRect().top + scrollY - 60), time: Number(e.getAttribute('data-film')) })))
    expect(marks.map((m) => m.time)).toEqual([0.75, 4, 10, 20, 43.4, 49, 56])
    const to = (y: number) => page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
    for (const m of [...marks, marks[2]]) {
      await to(m.at + 1)
      await expect.poll(async () => Math.abs((await time()) - m.time), { message: `section at ${m.time}s` }).toBeLessThan(0.5)
    }
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true) // moved by scrolling, not playing
    await to(marks[2].at + ((16.6 - 10) / 10) * (marks[3].at - marks[2].at))
    await expect(page.getByTestId('subtitle')).toContainText('Three cars behind us.')
    await to(marks[1].at + (marks[2].at - marks[1].at) * 0.5)

    await page.getByRole('button', { name: 'Watch in 3D' }).click()
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => !v.paused && !v.muted && v.currentTime < 5)).toBe(true)
    await page.keyboard.press('Escape')
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.paused && v.muted)).toBe(true)
  })
}

const SCENES = ['book', 'rider', 'road', 'handover', 'delivered']
for (const viewport of [{ width: 390, height: 844 }, { width: 800, height: 948 }, { width: 1440, height: 900 }]) {
  test(`story scenes walk in, fit the screen and reverse at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    await expect(page.locator('[data-pinned]')).toHaveCount(5)
    const at = (id: string, share: number) => page.evaluate(([i, k]) => {
      const el = document.getElementById(i as string)!
      window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + (k as number) * (el.offsetHeight - innerHeight), behavior: 'instant' })
    }, [id, share])
    const cards = (id: string) => page.evaluate((i) => [...document.querySelectorAll(`#${i} > div > div:nth-child(2) > .walk`)].map((c) => {
      const r = c.getBoundingClientRect()
      return { opacity: Number(getComputedStyle(c).opacity), inside: r.top >= 60 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth + 1 }
    }), id)
    const wide = viewport.width >= 1024
    for (const id of SCENES) {
      await at(id, 0.3)
      await expect.poll(async () => (await cards(id))[0], { message: `${id} story` }).toEqual({ opacity: 1, inside: true })
      await at(id, 0.75)
      await expect.poll(async () => (await cards(id))[1], { message: `${id} panel` }).toEqual({ opacity: 1, inside: true })
      if (!wide) expect((await cards(id))[0].opacity, `${id} story has left`).toBe(0)
    }
    await at('book', 0.3)
    await expect.poll(async () => (await cards('book'))[1].opacity).toBe(wide ? 1 : 0)
  })
}

test('a hidden scene panel is shown when reached by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const field = page.getByLabel('Weight (kg, up to 30)')
  await field.focus()
  await expect(page.locator('#book .walk').nth(1)).toHaveCSS('opacity', '1')
})

test('with reduced motion nothing is pinned or hidden', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Tell us where it is going.' })).toBeAttached()
  await expect(page.locator('[data-pinned], .walk')).toHaveCount(0)
})

test('the 3D picture is real: moving the pointer shifts near and far differently', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript(() => localStorage.setItem('kp-air', 'off')) // falling rain would never hold still
  await page.goto('/?watch')
  const film = page.getByTestId('film')
  await expect(page.getByRole('button', { name: 'Back to site' })).toBeVisible()
  await expect.poll(() => film.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true)
  await film.evaluate((v: HTMLVideoElement) => { v.pause(); v.currentTime = 5 })
  const stage = page.getByTestId('film-3d')
  const shot = async (x: number) => { await page.mouse.move(x, 450); await page.waitForTimeout(2200); return stage.screenshot() }
  const left = await shot(100), right = await shot(1340)
  expect(left.equals(right)).toBe(false)
  expect((await shot(1340)).equals(right), 'steady when nothing moves').toBe(true)
})

test('3D starts with the first movement, not during page load', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('film')).toHaveAttribute('src', /^blob:/)
  await page.waitForTimeout(500)
  const canvas = page.getByTestId('film-3d')
  await expect(canvas).toHaveClass(/opacity-0/)
  await page.mouse.move(200, 200)
  await expect(canvas).not.toHaveClass(/opacity-0/)
})

test('without WebGL the plain film is used', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith('webgl') ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest)
    } as typeof real
  })
  const asked: string[] = []
  page.on('request', (r) => r.url().endsWith('.mp4') && asked.push(r.url().split('/').pop()!))
  await page.goto('/')
  await expect(page.getByTestId('film')).toHaveAttribute('src', /^blob:/)
  await expect(page.getByTestId('film-3d')).toHaveCount(0)
  await expect(page.getByTestId('film')).toHaveCSS('object-fit', 'cover')
  expect(asked).toEqual(['film-wide.mp4'])
})

test.describe('installable offline shell', () => {
  test.use({ serviceWorkers: 'allow' })
  test('reloads without a network', async ({ page, context }) => {
    await page.goto('/')
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
    await page.reload()
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Every parcel arrives')
    const manifest = await page.locator('link[rel="manifest"]').getAttribute('href')
    expect(manifest).toBeTruthy()
  })
})
