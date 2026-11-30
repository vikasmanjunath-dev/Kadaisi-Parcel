import { expect, test } from '@playwright/test'
import { cleanup, newUser, sql } from '../helpers'
import { signUp, stubExternal } from './util'

test.use({ viewport: { width: 390, height: 844 } })
test.afterAll(() => { cleanup(); sql("update presence set heartbeat_at = now() - interval '1 hour' where user_id::text like '00000000-%'") })

test('60 live pins stay smooth while panning, CPU throttled 4x', async ({ page }) => {
  for (let i = 0; i < 30; i++) {
    const r = await newUser('rider')
    sql(`insert into presence (user_id, lat, lng) values ('${r.id}', ${12.97 + (i % 6) * 0.012}, ${80.22 + Math.floor(i / 6) * 0.012})`)
  }
  sql('update presence set heartbeat_at = now()')
  await stubExternal(page)
  await signUp(page, 'customer', 'Perf Customer')
  await page.goto('/app/map')
  await expect(page.getByRole('status').filter({ hasText: 'riders active' })).toContainText('60')
  await page.waitForTimeout(1500)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.evaluate(() => {
    const w = window as unknown as { frames_: number[] }
    w.frames_ = []
    let last = performance.now()
    const tick = (t: number) => { w.frames_.push(t - last); last = t; requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
  })
  for (let k = 0; k < 4; k++) {
    await page.mouse.move(200, 400); await page.mouse.down()
    await page.mouse.move(200 + (k % 2 ? 120 : -120), 400, { steps: 30 }); await page.mouse.up()
  }
  const frames = await page.evaluate(() => (window as unknown as { frames_: number[] }).frames_.slice(2).sort((a, b) => a - b))
  const median = frames[Math.floor(frames.length / 2)], p95 = frames[Math.floor(frames.length * 0.95)]
  console.log(`pins=${await page.locator('.pin, .pin-cluster').count()} frames=${frames.length} median=${median.toFixed(1)}ms p95=${p95.toFixed(1)}ms`)
  expect(median).toBeLessThan(20)
  expect(p95).toBeLessThan(50)
})
