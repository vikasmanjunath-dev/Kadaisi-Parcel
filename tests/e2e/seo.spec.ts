import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const SITE = 'https://kadaisi-parcel.vercel.app'
const paths = [...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/kadaisi-parcel\.vercel\.app([^<]*)<\/loc>/g)].map((m) => m[1])
// /track is drawn outside the shared layout, so it has no canonical link or page description of its own yet
const bare = new Set(['/track'])

test('every public page reads well to a search engine', async ({ page }) => {
  test.setTimeout(240_000)
  const titles = new Map<string, string>(), descriptions = new Map<string, string>()
  const problems: string[] = []
  for (const path of paths) {
    await page.goto(path)
    await expect(page.locator('h1').first()).toBeVisible()
    const d = await page.evaluate(() => ({
      title: document.title,
      description: document.querySelector<HTMLMetaElement>('meta[name=description]')?.content ?? '',
      h1: document.querySelectorAll('h1').length,
      canonical: document.querySelector<HTMLLinkElement>('link[rel=canonical]')?.href,
      noAlt: [...document.images].filter((i) => i.getAttribute('alt') === null).length,
      levels: [...document.querySelectorAll('h1,h2,h3,h4')].map((h) => Number(h.tagName[1])),
    }))
    if (d.h1 !== 1) problems.push(`${path}: ${d.h1} h1`)
    if (titles.has(d.title)) problems.push(`${path}: title also on ${titles.get(d.title)}`)
    titles.set(d.title, path)
    if (d.noAlt) problems.push(`${path}: ${d.noAlt} images without alt`)
    if (d.levels.some((l, i) => i && l > d.levels[i - 1] + 1)) problems.push(`${path}: a heading level is skipped (${d.levels.join('')})`)
    if (bare.has(path)) continue
    if (d.description.length < 70 || d.description.length > 160) problems.push(`${path}: description is ${d.description.length} characters`)
    if (path !== '/' && descriptions.has(d.description)) problems.push(`${path}: description also on ${descriptions.get(d.description)}`)
    descriptions.set(d.description, path)
    if (d.canonical !== `${SITE}${path}`) problems.push(`${path}: canonical is ${d.canonical}`)
  }
  expect(problems).toEqual([])
})
