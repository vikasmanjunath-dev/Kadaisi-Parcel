// Every public page at every common screen size, from a 320px phone to a 1920px desktop. A page passes when nothing scrolls
// sideways, nothing sits outside the screen, no heading or button is clipped, every control is big enough to tap on a phone,
// the page has one visible h1, and the console stays clean. All problems are collected and reported together.
import { expect, test, type Page } from '@playwright/test'

export const SIZES = {
  'phone-320': { width: 320, height: 640 }, 'phone-375': { width: 375, height: 667 }, 'phone-390': { width: 390, height: 844 },
  'phone-430': { width: 430, height: 932 }, 'tablet-768': { width: 768, height: 1024 }, 'tablet-1024': { width: 1024, height: 768 },
  'laptop-1280': { width: 1280, height: 800 }, 'desktop-1440': { width: 1440, height: 900 }, 'desktop-1920': { width: 1920, height: 1080 },
} as const

const ROUTES = ['/', '/services', '/services/same-day', '/services/intercity', '/solutions', '/pricing', '/partners', '/support', '/contact',
  '/riders', '/business', '/about', '/careers', '/guides', '/guides/pack-a-parcel', '/areas', '/areas/t-nagar', '/how-it-works',
  '/prohibited-items', '/privacy', '/terms', '/safety', '/cancellation', '/cookies', '/standards', '/sitemap', '/track', '/login', '/signup', '/no-such-page']

/** Problems on the page as it is now, in words a person can act on. */
async function audit(page: Page) {
  return page.evaluate(() => {
    const W = innerWidth, out: string[] = []
    const name = (e: Element) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.getAttribute('aria-label') ? `[${e.getAttribute('aria-label')}]` : ''} "${(e.textContent ?? '').trim().slice(0, 40)}"`
    const shown = (e: Element) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('.sr-only,[aria-hidden=true],.film-stage') }
    const scrolls = (e: Element) => { for (let p = e.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') { if (p !== document.body && p.tagName !== 'MAIN' && p.tagName !== 'ASIDE') return true } } return false }
    if (document.documentElement.scrollWidth > W + 1) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth}px wide on a ${W}px screen`)
    for (const e of document.querySelectorAll('main *, header *, footer *')) {
      if (!shown(e) || scrolls(e)) continue
      const r = e.getBoundingClientRect()
      if (r.right > W + 1 || r.left < -1) { out.push(`off screen (${Math.round(r.left)}–${Math.round(r.right)}px): ${name(e)}`); if (out.length > 12) break }
    }
    for (const e of document.querySelectorAll('main :is(h1,h2,h3,button,a,dd,label)')) {
      if (!shown(e)) continue
      const s = getComputedStyle(e)
      if ((s.overflow === 'hidden' || s.textOverflow === 'ellipsis') && e.scrollWidth > e.clientWidth + 1) out.push(`clipped text: ${name(e)}`)
    }
    if (W < 768) for (const e of document.querySelectorAll('header :is(a,button), main :is(button,input,select,textarea,[role=tab],[role=radio]), main a[class*="button"], main a.press')) {
      if (!shown(e)) continue
      const r = e.getBoundingClientRect(), hit = getComputedStyle(e, '::after') // a transparent ::after can enlarge the hit area
      const grow = hit.position === 'absolute' ? Math.max(0, -parseFloat(hit.top) || 0) * 2 : 0
      if (r.height + grow < 36 || r.width < 36) out.push(`too small to tap (${Math.round(r.width)}×${Math.round(r.height)}): ${name(e)}`)
    }
    const h1 = [...document.querySelectorAll('h1')].filter(shown)
    if (h1.length !== 1) out.push(`${h1.length} visible h1 headings`)
    for (const img of document.querySelectorAll('main img')) if ((img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth === 0 && shown(img)) out.push(`broken image: ${(img as HTMLImageElement).src}`)
    return out
  })
}

for (const [size, viewport] of Object.entries(SIZES)) {
  test(`every page fits and works at ${size}`, async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize(viewport)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(`${page.url()}: ${e.message}`))
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|WebGL|GPU/i.test(m.text())) errors.push(`${page.url()}: ${m.text()}`) })
    const problems: string[] = []
    for (const route of ROUTES) {
      await page.goto(route)
      await page.getByRole('heading', { level: 1 }).first().waitFor({ timeout: 15_000 })
      await page.waitForTimeout(350) // the page fade-in
      for (const p of await audit(page)) problems.push(`${route}: ${p}`)
    }
    expect(problems, problems.join('\n')).toEqual([])
    expect(errors, errors.join('\n')).toEqual([])
  })
}

test('phone: the menu opens, reaches every section, and closes on navigation', async ({ page }) => {
  await page.setViewportSize(SIZES['phone-375'])
  await page.goto('/services')
  await expect(page.getByRole('navigation', { name: 'Site', exact: true })).toBeHidden()
  await page.getByRole('button', { name: 'Menu' }).click()
  const menu = page.getByRole('navigation', { name: 'Site menu' })
  for (const name of ['Services', 'Solutions', 'Pricing', 'Partners', 'Support', 'Contact']) await expect(menu.getByRole('link', { name, exact: true })).toBeVisible()
  await menu.getByRole('link', { name: 'Pricing', exact: true }).click()
  await expect(page).toHaveURL(/\/pricing$/)
  await expect(menu).toBeHidden()
})

test('phone: the interactive tools work by touch', async ({ browser }) => {
  const page = await browser.newPage({ viewport: SIZES['phone-390'], hasTouch: true, isMobile: true })
  await page.goto('/services')
  await page.getByRole('button', { name: 'Bulky but light' }).tap()
  await expect(page.getByText('Van and mini truck delivery, Express')).toBeVisible()
  await page.goto('/pricing')
  await page.getByRole('slider', { name: 'Road distance' }).fill('18')
  await expect(page.getByText('Total for this trip')).toBeVisible()
  await expect(page.getByRole('radiogroup', { name: 'Compare speeds' }).getByRole('radio', { name: /Express/ })).toContainText('312')
  await page.goto('/solutions')
  await page.getByRole('tab', { name: 'An office' }).tap()
  await expect(page.getByRole('tabpanel')).toContainText('Paperwork between branches')
  await page.goto('/support')
  await page.getByLabel('Tracking number').fill('bad')
  await page.getByRole('button', { name: 'Track', exact: true }).tap()
  await expect(page.getByRole('form', { name: 'Track a parcel' }).getByText('A tracking number is KP followed by 10 digits.')).toBeVisible()
  await page.close()
})

test('phone: the section bar scrolls sideways inside itself, not the page', async ({ page }) => {
  await page.setViewportSize(SIZES['phone-320'])
  await page.goto('/services')
  const bar = page.getByRole('navigation', { name: 'On this page' })
  await expect(bar).toBeVisible()
  await bar.getByRole('link', { name: 'Coming soon' }).click()
  await expect(page.getByRole('heading', { name: 'Coming soon', level: 2 })).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

// every control in the site's header, footer and section bar is at least 44 px each way, on the narrowest and a common phone
for (const width of [320, 390]) {
  test(`touch targets in the header, footer and section bar are 44 px at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const path of ['/', '/privacy', '/pricing']) {
      await page.goto(path)
      await page.locator('footer a').first().waitFor()
      await page.waitForTimeout(500)
      const small = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('header a, header button, footer a, footer button, nav a, nav button')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).visibility !== 'hidden' && (r.width < 43.5 || r.height < 43.5) })
        .map((e) => `${(e.getAttribute('aria-label') || e.textContent)!.trim().slice(0, 20)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`))
      expect(small, path).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `${path} sideways`).toBe(false)
    }
  })
}
