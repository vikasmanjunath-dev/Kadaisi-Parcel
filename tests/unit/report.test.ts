import { beforeEach, describe, expect, it, vi } from 'vitest'

const send = vi.fn(() => Promise.resolve(new Response()))
const load = async () => { vi.resetModules(); return (await import('../../src/lib/report')).report }
beforeEach(() => {
  send.mockClear()
  vi.stubGlobal('fetch', send)
  vi.stubGlobal('location', { pathname: '/track' })
  vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test')
})

describe('R-018: what gets reported', () => {
  it('sends the same fault once, and at most three different ones per visit', async () => {
    const report = await load()
    for (const message of ['one', 'one', 'two', 'three', 'four']) report(new Error(message))
    expect(send).toHaveBeenCalledTimes(3)
  })
  it('leaves out our own "No connection" message, which is what a dropped request becomes', async () => {
    const report = await load()
    report(new Error('No connection. Check your internet and try again.'))
    expect(send).not.toHaveBeenCalled()
    report(new Error('Something else broke'))
    expect(send).toHaveBeenCalledTimes(1)
  })
  it('leaves out network noise and browser add-ons', async () => {
    const report = await load()
    report(new TypeError('Failed to fetch'))
    report(new Error('boom'), 'chrome-extension://abc/content.js')
    report(Object.assign(new Error('bang'), { stack: 'at moz-extension://abc/x.js:1:1' }))
    expect(send).not.toHaveBeenCalled()
    report(new Error('real'), 'https://kadaisi-parcel.vercel.app/assets/index.js')
    expect(send).toHaveBeenCalledTimes(1)
    // ours, merely passing through an add-on's wrapper
    report(Object.assign(new Error('ours'), { stack: 'Error: ours\n    at load (https://kadaisi-parcel.vercel.app/assets/index.js:1:1)\n    at chrome-extension://abc/wrap.js:1:1' }))
    expect(send).toHaveBeenCalledTimes(2)
  })
})
