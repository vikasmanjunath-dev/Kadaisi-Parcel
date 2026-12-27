import { expect, test } from '@playwright/test'
import { sql } from '../helpers'
import AxeBuilder from '@axe-core/playwright'
import { filmBackdrop, stubExternal } from './util'

test.beforeEach(({ page }) => filmBackdrop(page))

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
      expect(new URL(page.url()).pathname, href).toBe(href.split(/[?#]/)[0])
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

test('menu, quote and film persist across pages', async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage()
  await page.goto('/')
  const film = page.getByTestId('film')
  await expect(page.getByTestId('phone-theme')).toBeVisible()
  await film.evaluate((v: HTMLVideoElement) => { v.dataset.same = '1' })
  const before = await page.getByTestId('quote').textContent()
  await page.getByLabel('Weight (kg, up to 30)').fill('10')
  await expect(page.getByTestId('quote')).not.toHaveText(before!)
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('navigation', { name: 'Site menu' }).getByRole('link', { name: 'Pricing' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pricing' })).toBeVisible()
  await expect(film).toHaveAttribute('data-same', '1') // not remounted
})

// Phones and tablets without the 3D road (no graphics chip, as in these tests, reduced motion or data saver): the home
// page shows each scene's still as its card arrives, with no video scrubbed under the finger (that is what made
// scrolling stutter), and the film is downloaded only when the visitor asks to watch it.
for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
  test(`phone home: each scene's tint follows the scroll, the film waits to be asked for, at ${viewport.width}px`, async ({ browser }) => {
    const page = await (await browser.newContext({ viewport, hasTouch: true, isMobile: true })).newPage()
    const asked: string[] = []
    page.on('request', (r) => r.url().endsWith('.mp4') && asked.push(r.url().split('/').pop()!))
    await page.goto('/')
    const still = page.getByTestId('phone-theme')
    await expect(still).toHaveAttribute('data-scene', 'home')
    // the phone theme fills the screen behind the cards, as the road does on a desktop; no 3D, no pictures
    expect(await page.getByTestId('film-stage').boundingBox()).toMatchObject({ x: 0, y: 0, width: viewport.width, height: viewport.height })
    await expect(page.getByTestId('home-road')).toHaveCount(0)
    for (const name of ['price', 'rider', 'areas', 'handover', 'questions', 'end']) {
      await page.evaluate((n) => { const el = document.querySelector(`[data-still="${n}"]`)!; scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 0.4, behavior: 'instant' }) }, name)
      await expect(still, name).toHaveAttribute('data-scene', name)
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await expect(still).toHaveAttribute('data-scene', 'home')
    await expect(page.getByTestId('film-3d')).toHaveCount(0)
    await page.waitForTimeout(1500)
    expect(asked, 'no film downloaded just for scrolling').toEqual([])

    const film = page.getByTestId('film')
    await page.getByRole('button', { name: 'Watch the film' }).click()
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => !v.paused && !v.muted), { timeout: 30_000 }).toBe(true)
    expect(asked).toEqual(['film3d-layers-small.mp4'])
    await page.getByRole('button', { name: 'Back to site' }).click()
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.paused && v.muted)).toBe(true)
    await expect(still).toBeVisible()
  })
}

// the background's vehicles must cost nothing at rest (offset-path restyled the page 60 times a second), and the
// delivery code is only "checked" once the parcel is delivered
test('phone home: at rest the page does no restyling, and the code story is in order', async ({ browser, browserName }) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage()
  await page.goto('/')
  await expect(page.getByTestId('phone-theme')).toBeVisible()
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Performance.enable')
    const restyles = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'RecalcStyleCount')!.value
    await page.waitForTimeout(5000)
    const before = await restyles()
    await page.waitForTimeout(3000)
    expect((await restyles()) - before).toBeLessThan(30)
  }
  // the panel always says it is an illustration, and its kilometres are the road's (about 2,300 from Bengaluru to Ahmedabad)
  const row = page.locator('.phone-hud-row')
  await expect(page.locator('.phone-note')).toHaveText('ILLUSTRATION · WE DELIVER IN CHENNAI ONLY')
  await expect(row).toContainText('~0000 KM')
  await expect(row).toContainText('NEXT CHENNAI ~0346 KM')
  await page.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' }))
  await expect(row).toContainText('~2311 KM')
  await expect(page.locator('.phone-note')).toBeVisible()
  // while the India map and the Chennai map overlap during the zoom, the India map's names step aside
  const faded = await page.evaluate(async () => {
    const max = document.documentElement.scrollHeight - innerHeight, seen = new Set<string>()
    for (let f = 0.02; f < 0.08; f += 0.004) { scrollTo(0, max * f); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); seen.add(document.querySelector<HTMLElement>('[data-testid=phone-theme]')!.dataset.fade ?? '') }
    return [...seen].sort()
  })
  expect(faded).toEqual(['0', '1'])
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  const code = page.locator('.phone-code')
  for (const [name, text] of [['handover', 'DELIVERY CODE'], ['questions', 'DELIVERY CODE'], ['end', 'CHECKED AT THE DOOR']]) {
    await page.evaluate((n) => { const el = document.querySelector(`[data-still="${n}"]`)!; scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 0.4, behavior: 'instant' }) }, name)
    await expect(code, name).toContainText(text)
  }
})

// a weak phone connection can drop the background's own file: the page must stay, only without the picture
test('phone home still works when the background file fails to load', async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage()
  await page.route(/\/assets\/PhoneTheme-[^/]*\.js$/, (r) => r.abort())
  await page.goto('/')
  await page.waitForTimeout(1500)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Send a parcel' }).first()).toBeVisible()
})

test('inner pages download no film and run no 3D, on any screen', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (r) => r.url().endsWith('.mp4') && asked.push(r.url()))
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport)
    for (const path of ['/services', '/pricing', '/support']) {
      await page.goto(path)
      await page.mouse.move(300, 300); await page.mouse.wheel(0, 400) // the movements that would wake the 3D film
      await page.waitForTimeout(1200)
      await expect(page.getByTestId('film-3d'), `${path}: nothing drawn`).toHaveClass(/opacity-0/)
      expect(await page.getByTestId('film').getAttribute('src'), path).toBeNull()
    }
  }
  expect(asked).toEqual([])
})

test('phones: no backdrop blur to redraw while scrolling, on the home page or inner pages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const path of ['/', '/pricing']) {
    await page.goto(path)
    const blurred = await page.locator('.glass, .section-head').evaluateAll((els) => els.filter((e) => { const s = getComputedStyle(e); return (s.backdropFilter || (s as unknown as { webkitBackdropFilter?: string }).webkitBackdropFilter || 'none') !== 'none' }).length)
    expect(blurred, path).toBe(0)
  }
})

// Desktop: the film reaches every scene from first to last, then finishes as the footer arrives
for (const viewport of [{ width: 1440, height: 900 }]) {
  test(`film reaches its first and last scenes at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    const film = page.getByTestId('film')
    await expect(film).toHaveAttribute('src', /^blob:/)
    const stage = page.getByTestId('film-3d')
    await expect(stage).toBeVisible()
    const portrait = viewport.height > viewport.width
    const box = (await stage.boundingBox())!
    // the whole frame, uncropped, under the header: at the top of a tall screen, centred below it on a wide one
    expect(box.width / box.height).toBeCloseTo(1920 / 804, 1)
    expect(box.width).toBe(viewport.width)
    if (portrait) expect(box.y).toBeCloseTo(60, 0)
    else { expect(box.y).toBeGreaterThanOrEqual(60); expect(box.y + box.height).toBeLessThanOrEqual(viewport.height) }
    const time = () => film.evaluate((v: HTMLVideoElement) => v.currentTime)
    const below = portrait ? box.y + box.height : 60
    const marks = await page.locator('[data-film]').evaluateAll((els, under) => els.map((e) => ({ at: Math.max(0, e.getBoundingClientRect().top + scrollY - under), time: Number(e.getAttribute('data-film')) })), below)
    expect(marks.map((m) => m.time)).toEqual([0.75, 4, 10, 20, 43.4, 49, 56.25])
    const to = (y: number) => page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
    for (const m of [...marks, marks[0]]) {
      await to(m.at + 1)
      await expect.poll(async () => Math.abs((await time()) - m.time), { message: `scene at ${m.time}s` }).toBeLessThan(0.5)
    }
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true) // moved by scrolling, not playing
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
    await expect.poll(time, { message: 'last scene' }).toBeGreaterThan(58)
    await to(marks[2].at + ((16.6 - 10) / 10) * (marks[3].at - marks[2].at))
    await expect(page.getByTestId('subtitle')).toContainText('Three trucks behind us.')

    await page.getByRole('button', { name: 'Watch the film' }).click()
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => !v.paused && !v.muted && v.currentTime < 5)).toBe(true)
    await page.keyboard.press('Escape')
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.paused && v.muted)).toBe(true)
  })
}

for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
  test(`six scenes, one main button each, nothing over the end card at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    await expect(page.locator('main section.scene')).toHaveCount(6)
    const buttons = await page.locator('main section.scene').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('[class*="on-accent"]:is(a, button):not([role="radio"])')].map((b) => b.textContent)))
    expect(buttons).toEqual([['Send a parcel'], ['Get price'], ['Choose rider'], ['Track'], ['How it works'], ['Contact us']])
    expect(await page.locator('.end-card').textContent()).toBe('')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })
}

test('panels stay still while the film moves', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const panel = page.locator('#price .glass').first()
  const left = () => panel.evaluate((e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().width, getComputedStyle(e).transform, getComputedStyle(e).opacity])
  await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }))
  const first = await left()
  await page.evaluate(() => window.scrollTo({ top: 1300, behavior: 'instant' }))
  expect(await left()).toEqual(first)
  expect(first[2]).toBe('none')
})

test('planned services are not in the footer; they sit together as coming soon with no price', async ({ page }) => {
  await page.goto('/services')
  await expect(page.locator('footer a[href="/services/house-shifting"]')).toHaveCount(0)
  await expect(page.locator('footer a[href="/services#coming-soon"]')).toHaveCount(1)
  const soon = page.getByRole('region', { name: 'Coming soon' })
  await expect(soon.locator('a[href="/services/house-shifting"]')).toBeVisible()
  await expect(soon).not.toContainText('₹')
  await page.goto('/')
  await page.locator('footer a[href="/services#coming-soon"]').click()
  await expect(page.getByRole('heading', { name: 'Coming soon' })).toBeInViewport()
})

test('the 3D picture is real: moving the pointer shifts near and far differently', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript(() => localStorage.setItem('kp-air', 'off')) // falling rain would never hold still
  await page.goto('/?watch')
  const film = page.getByTestId('film')
  await expect(page.getByRole('button', { name: 'Back to site' })).toBeVisible()
  await expect.poll(() => film.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true)
  // Wait for the real condition: the film itself shows its picture at 5 s (brightness about 35; the stale opening frame is about 12).
  // WebKit under load sometimes keeps the old picture after a paused jump, and a visitor scrolling jumps again: so does the test.
  await expect.poll(() => film.evaluate((v: HTMLVideoElement) => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 36
    const x = c.getContext('2d')!; x.drawImage(v, 0, 0, 64, 36)
    const d = x.getImageData(0, 0, 64, 36).data; let sum = 0
    for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2]
    const shown = !v.seeking && Math.abs(v.currentTime - 5) < 0.05 && sum / (64 * 36 * 3) > 25
    if (!shown) { v.play().catch(() => {}); setTimeout(() => { v.pause(); v.currentTime = 5 }, 300) } // roll a little, then jump back
    return shown
  }), { message: 'the browser never showed the film at 5 s (kept the old picture)', timeout: 40_000, intervals: [1500] }).toBe(true)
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
  await expect(canvas).not.toHaveClass(/opacity-0/, { timeout: 60_000 }) // a machine without a graphics card draws the first frame slowly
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
  await expect(page.getByTestId('film')).toHaveCSS('object-fit', 'contain') // home shows the whole frame
  await page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'Services' }).click()
  await expect(page.getByTestId('film')).toHaveCSS('object-fit', 'cover') // elsewhere it is a backdrop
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

test('film buttons never sit on a home card on a desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 857 })
  await page.goto('/')
  for (const id of ['price', 'questions']) {
    await page.evaluate((i) => window.scrollTo({ top: document.getElementById(i)!.getBoundingClientRect().top + scrollY - 60, behavior: 'instant' }), id)
    const panel = (await page.locator(`#${id} .glass`).first().boundingBox())!
    const controls = (await page.getByTestId('film-controls').boundingBox())!
    expect(controls.x + controls.width, id).toBeLessThanOrEqual(panel.x)
  }
})

test('desktop home: cards and header centred, no empty stretches, and a full-page capture stays intact', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 860 })
  await page.goto('/')
  await expect(page.locator('main section.scene')).toHaveCount(6)
  // at every scroll position down to the end card, some panel is in view
  const bare = await page.evaluate(() => {
    const end = document.querySelector('.end-card')!.getBoundingClientRect().top + scrollY
    const panels = [...document.querySelectorAll('main section.scene .glass')].map((e) => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY] })
    const gaps: number[] = []
    for (let y = 0; y < end - innerHeight; y += 100) if (!panels.some(([t, b]) => b > y + 60 && t < y + innerHeight)) gaps.push(y)
    return gaps
  })
  expect(bare).toEqual([])
  // the header's content and every card sit in the middle of the page
  const off = await page.locator('header > div, main section.scene .scene-column .glass').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return Math.abs((r.left + r.right) / 2 - document.documentElement.clientWidth / 2) }))
  expect(off).toHaveLength(7)
  expect(Math.max(...off)).toBeLessThan(2)
  // the film layer never grows past one screen, even unpinned as capture tools do
  const unpinned = await page.getByTestId('film-stage').evaluate((e) => { (e as HTMLElement).style.position = 'absolute'; return e.getBoundingClientRect().height })
  expect(unpinned).toBeLessThanOrEqual(860)
  await expect(page.locator('.still')).toHaveCount(7)
})

test('desktop home shows the whole film frame under the header, with the buttons below it', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 860 })
  await page.goto('/')
  const video = page.getByTestId('film')
  const box = (await video.boundingBox())!
  expect(box.width / box.height).toBeCloseTo(1920 / 804, 1)
  expect(box.y).toBeGreaterThanOrEqual(60)
  const controls = (await page.getByTestId('film-controls').boundingBox())!
  expect(controls.y).toBeGreaterThanOrEqual(box.y + box.height - 1)
})

test.describe('desktop home: the 3D road', () => {
  test.use({ viewport: { width: 1440, height: 900 } })
  test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('kp-road', 'on')))

  test.slow()
  // phones only (2026-12-09, owner): their own light background, no road to build; tablets and computers keep the 3D road
  test('a narrow desktop window or a tablet keeps the road, not the phone theme', async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    await page.addInitScript(() => localStorage.setItem('kp-road', 'on'))
    await page.goto('/')
    await expect(async () => { await page.mouse.move(120 + Math.random() * 50, 200); await expect(page.getByTestId('home-road')).toHaveCount(1, { timeout: 1500 }) }).toPass({ timeout: 30_000 })
    await expect(page.getByTestId('phone-theme')).toHaveCount(0)
    await page.close()
  })
  for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 780 }]) {
    test(`phones get the parcel's journey instead, at ${viewport.width}px`, async ({ browser }) => {
      const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true })
      await page.addInitScript(() => localStorage.setItem('kp-road', 'on'))
      let bytes = 0
      page.on('response', async (r) => { try { bytes += (await r.body()).length } catch { /* gone */ } })
      await page.goto('/', { waitUntil: 'networkidle' })
      await expect(page.getByTestId('phone-theme')).toBeVisible()
      await page.evaluate(() => scrollBy(0, 400))
      await page.waitForTimeout(800)
      await expect(page.getByTestId('home-road')).toHaveCount(0)
      expect(bytes, 'the home page costs a phone under 2 MB').toBeLessThan(2_000_000)
      expect(await page.getByTestId('film-stage').boundingBox()).toMatchObject({ x: 0, y: 0, width: viewport.width, height: viewport.height })
      await page.close()
    })
  }

  // a phone held sideways is wider than 600 px but is still a phone: it gets the map, with the note and the film button clear of each other and of the card
  for (const viewport of [{ width: 844, height: 390 }, { width: 667, height: 375 }, { width: 568, height: 320 }]) {
    test(`phones on their side get the parcel's journey too, at ${viewport.width}x${viewport.height}`, async ({ browser }) => {
      const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true })
      await page.addInitScript(() => localStorage.setItem('kp-road', 'on'))
      await page.goto('/', { waitUntil: 'networkidle' })
      await expect(page.getByTestId('phone-theme')).toBeVisible()
      await expect(page.getByTestId('home-road')).toHaveCount(0)
      const box = async (sel: string) => page.locator(sel).first().boundingBox()
      const note = (await box('.phone-note'))!, hud = (await box('.phone-hud'))!, film = (await box('[data-testid=film-controls]'))!
      const card = (await page.evaluate(() => { const r = [...document.querySelectorAll('.scene-column > div')].map((e) => e.getBoundingClientRect()).find((r) => r.width > 150 && r.bottom > 0 && r.top < innerHeight); return r ? { x: r.left, y: r.top, width: r.width, height: r.height } : null }))!
      const hit = (a: { x: number; y: number; width: number; height: number }, z: typeof a) => a.x < z.x + z.width && a.x + a.width > z.x && a.y < z.y + z.height && a.y + a.height > z.y
      expect(hit(note, film), 'the film button covers the Chennai-only note').toBe(false)
      expect(hit(hud, card), 'the card covers the route panel').toBe(false)
      for (const sel of ['.phone-scale', '.phone-legend', '.phone-code']) { const el = page.locator(sel).first(); if (await el.count() && await el.isVisible()) expect(hit((await el.boundingBox())!, hud), `${sel} overlaps the route panel`).toBe(false) }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
      await page.close()
    })
  }
  test('a tablet on its side keeps the road', async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true })
    await page.addInitScript(() => localStorage.setItem('kp-road', 'on'))
    await page.goto('/')
    await expect(page.getByTestId('phone-theme')).toHaveCount(0)
    await page.close()
  })

  test('fills the window, and scrolling moves from one scene of the story to the next', async ({ page, browserName }) => {
    await stubExternal(page)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    const asked: string[] = []
    page.on('request', (r) => r.url().endsWith('.mp4') && asked.push(new URL(r.url()).pathname))
    await page.addInitScript(() => {
      const w = window as unknown as { blocked: string[] }
      w.blocked = []
      addEventListener('securitypolicyviolation', (e) => w.blocked.push(`${e.violatedDirective} ${e.blockedURI}`))
    })
    await page.goto('/')
    let nudge = 0
    const ready = () => page.evaluate(() => document.querySelector('[data-testid=home-road]')?.getAttribute('data-ready') ?? null)
    await expect.poll(async () => { await page.mouse.move(200 + (nudge++ % 20), 200); return ready() }, { timeout: 60_000 }).toBe('1')
    const road = page.getByTestId('home-road')
    expect(await road.boundingBox()).toMatchObject({ x: 0, y: 0, width: 1440, height: 900 })
    await expect(road).toHaveAttribute('data-scene', 'depot')
    await page.evaluate(() => window.scrollTo({ top: document.getElementById('price')!.getBoundingClientRect().top + scrollY - 60, behavior: 'instant' }))
    await expect(road).toHaveAttribute('data-scene', 'boss', { timeout: 30_000 })
    // each scene's second card stands to one side of the picture, whole inside the window
    const beats = await page.locator('main .scene-beat > div').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(), w = document.documentElement.clientWidth; return { inside: r.left >= 0 && r.right <= w, off: Math.abs((r.left + r.right) / 2 - w / 2), shown: r.width > 0 } }))
    expect(beats).toHaveLength(6)
    expect(beats.every((b) => b.shown && b.inside && b.off > 200)).toBe(true)
    // every scene's first card stays centred over the road, except the delivery-code card: it steps right so the held-up specs stay clear
    const off = await page.locator('main section.scene:not(#handover) .scene-column .glass').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return Math.abs((r.left + r.right) / 2 - document.documentElement.clientWidth / 2) }))
    expect(Math.max(...off)).toBeLessThan(2)
    const stepped = await page.locator('#handover .scene-column .glass').evaluate((e) => (e.getBoundingClientRect().left + e.getBoundingClientRect().right) / 2 - document.documentElement.clientWidth / 2)
    expect(stepped).toBeGreaterThan(100)
    await page.getByRole('button', { name: 'Go to: Tracking' }).click()
    await expect(road).toHaveAttribute('data-scene', 'men', { timeout: 60_000 })
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id} ${v.nodes[0].target}`)).toEqual([])
    expect(asked).toEqual([]) // no film clips at all: the scenes are acted in 3D
    expect(await page.evaluate(() => (window as unknown as { blocked: string[] }).blocked)).toEqual([]) // content policy
    // leaving home takes the road away; the page's own canvas covers the film, so none is fetched; coming back restores the road
    await page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'Services' }).click()
    await expect(road).toHaveCount(0)
    await page.waitForTimeout(1500)
    expect(await page.getByTestId('film').getAttribute('src')).toBeNull()
    expect(asked).toEqual([])
    await page.getByRole('link', { name: 'Kadaisi Parcel' }).first().click()
    // rebuilding the 3D world in software drawing (headless Chromium here) takes minutes: checked in Firefox and WebKit
    if (browserName !== 'chromium') await expect(page.getByTestId('home-road')).toHaveAttribute('data-ready', '1', { timeout: 60_000 })
    expect(errors).toEqual([])
  })

  test('every scene is aligned: no two people or vehicles overlap', async ({ page, browserName }) => {
    test.skip(browserName === 'chromium', 'headless Chromium draws in software here, too slowly to walk through all thirteen scenes')
    test.slow()
    await stubExternal(page)
    await page.goto('/')
    let nudge = 0
    const ready = () => page.evaluate(() => document.querySelector('[data-testid=home-road]')?.getAttribute('data-ready') ?? null)
    await expect.poll(async () => { await page.mouse.move(200 + (nudge++ % 20), 200); return ready() }, { timeout: 60_000 }).toBe('1')
    const scenes = new Set<string>()
    for (const id of ['home', 'price', 'rider', 'areas', 'handover', 'questions']) for (const plus of [0, 400, 900, 1500]) {
      await page.evaluate(([i, extra]) => window.scrollTo({ top: document.getElementById(i as string)!.getBoundingClientRect().top + scrollY - 60 + (extra as number), behavior: 'instant' }), [id, plus])
      await page.waitForTimeout(900)
      scenes.add((await page.getByTestId('home-road').getAttribute('data-scene')) ?? '')
    }
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight - innerHeight - 300, behavior: 'instant' }))
    await page.waitForTimeout(1500)
    scenes.add((await page.getByTestId('home-road').getAttribute('data-scene')) ?? '')
    expect(scenes.size).toBeGreaterThanOrEqual(10) // the walk really passed through the story
    await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=home-road]')?.getAttribute('data-overlaps')), { timeout: 20_000 }).toBe('0')
  })

  test('is built and drawn apart from the page where the browser allows (the Chrome family), so loading never freezes it', async ({ page, browserName }) => {
    await page.goto('/')
    await page.mouse.move(300, 300)
    await expect(page.getByTestId('home-road')).toHaveAttribute('data-ready', '1', { timeout: 60_000 })
    expect(page.workers().some((w) => /road\.worker/.test(w.url()))).toBe(browserName === 'chromium')
  })

  for (const size of [{ width: 1000, height: 570 }, { width: 1280, height: 720 }]) {
    test(`a card passing the captions covers them, never the other way round, at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size)
      await stubExternal(page)
      await page.goto('/')
      let nudge = 0
      await expect.poll(async () => { await page.mouse.move(100 + (nudge++ % 7), 100); return page.evaluate(() => document.querySelector('[data-testid=home-road]')?.getAttribute('data-ready') ?? null) }, { timeout: 60_000 }).toBe('1')
      // scrolled through the whole page: wherever a caption (fixed to the screen) and a card (scrolling) share pixels, the card is on top and the caption has faded away
      const covered = await page.evaluate(async () => {
        const bad = new Set<string>()
        const end = document.documentElement.scrollHeight - innerHeight
        for (let y = 0; y < end; y += 100) {
          scrollTo({ top: y, behavior: 'instant' })
          await new Promise((done) => setTimeout(done, 120))
          const captions = [...document.querySelectorAll('[data-testid=scene-dialogue] p, [data-testid=scene-purpose], [data-testid=scene-service], [data-testid=scene-caption]')]
          for (const c of captions) {
            const a = c.getBoundingClientRect()
            for (const k of document.querySelectorAll('main .scene-column > div, main .scene-beat > div')) {
              const b = k.getBoundingClientRect()
              const x0 = Math.max(a.left, b.left), x1 = Math.min(a.right, b.right), y0 = Math.max(a.top, b.top), y1 = Math.min(a.bottom, b.bottom)
              if (a.width && x1 - x0 > 4 && y1 - y0 > 4) {
                const name = (c as HTMLElement).dataset.testid ?? 'dialogue', top = document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2)
                if (top && !k.contains(top)) { bad.add(`${name} over a card at ${y}`); continue }
                // the caption steps aside: flagged, then faded out (waited for, so a slow machine is not misjudged)
                const box = c.closest('[data-caption]') as HTMLElement
                for (let i = 0; i < 40 && !box.hasAttribute('data-covered'); i++) await new Promise((done) => setTimeout(done, 50))
                await Promise.all(box.getAnimations().map((x) => x.finished.catch(() => undefined)))
                if (Number(getComputedStyle(box).opacity) > 0.05) bad.add(`${name} shows through a card at ${y}`)
              }
            }
          }
        }
        return [...bad]
      })
      expect(covered).toEqual([])
    })
  }

  test('is never shown half-built: invisible until its first scene is ready, then faded in', async ({ page }) => {
    await page.addInitScript(() => {
      const seen = { early: 0, frames: 0 }
      ;(window as unknown as { __road: typeof seen }).__road = seen
      const tick = () => {
        const c = document.querySelector<HTMLElement>('[data-testid=home-road]')
        if (c && !c.dataset.ready) { seen.frames++; if (Number(getComputedStyle(c).opacity) > 0.05) seen.early++ }
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    await page.goto('/')
    await page.mouse.move(300, 300)
    await expect(page.getByTestId('home-road')).toHaveAttribute('data-ready', '1', { timeout: 60_000 })
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('[data-testid=home-road]')!).opacity)).toBe('1')
    expect(await page.evaluate(() => (window as unknown as { __road: { early: number } }).__road.early)).toBe(0) // not one frame was visible before it was ready
  })

  test('arrives on a phone without moving the cards, and the headings never skip a level', async ({ browser, browserName }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })
    const page = await context.newPage()
    await page.addInitScript(() => {
      localStorage.setItem('kp-road', 'on')
      const seen = window as unknown as { __shift: number }
      seen.__shift = 0
      if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) new PerformanceObserver((list) => { for (const e of list.getEntries()) seen.__shift += (e as unknown as { value: number }).value }).observe({ type: 'layout-shift', buffered: true })
    })
    await page.goto('/')
    await page.getByRole('heading', { level: 1 }).waitFor()
    await page.waitForTimeout(2500)
    if (browserName === 'chromium') expect(await page.evaluate(() => (window as unknown as { __shift: number }).__shift)).toBeLessThan(0.05) // only Chromium reports layout shifts
    const levels = await page.locator('main :is(h1, h2, h3, h4)').evaluateAll((els) => els.map((e) => Number(e.tagName[1])))
    expect(levels.every((l, i) => i === 0 || l <= levels[i - 1] + 1)).toBe(true)
    await context.close()
  })

  test('stays away when the visitor asks for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.getByRole('heading', { level: 1 }).waitFor()
    await page.mouse.move(300, 300)
    await page.waitForTimeout(1500)
    await expect(page.getByTestId('home-road')).toHaveCount(0)
    await expect(page.locator('.site')).not.toHaveAttribute('data-road', '')
  })
})

test('a new page opens at its top, and going back returns to the place that was left', async ({ page }) => {
  await stubExternal(page)
  await page.goto('/how-it-works')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.locator('footer a[href="/privacy"]').waitFor()
  await page.evaluate(() => window.scrollTo({ top: 99999, behavior: 'instant' }))
  const left = await page.evaluate(() => scrollY)
  expect(left).toBeGreaterThan(300)
  await page.locator('footer a[href="/privacy"]').click()
  await expect(page).toHaveURL(/\/privacy$/)
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.goBack()
  await expect(page).toHaveURL(/\/how-it-works$/)
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 5000 }).toBeGreaterThan(left - 80)
  await page.goForward()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
})
