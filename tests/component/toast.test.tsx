// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider, toastMs, useToast } from '../../src/components/Toast'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
beforeEach(() => vi.useFakeTimers())
afterEach(() => { cleanup(); vi.useRealTimers() })

let show: (m: string) => void = () => {}
const Grab = () => { show = useToast(); return null }
const mount = () => render(<ToastProvider><Grab /></ToastProvider>)

describe('the hide timer', () => {
  it('is cleared when the provider unmounts', () => {
    const { unmount } = mount()
    act(() => show('Saved'))
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('toast', () => {
  it('lasts about 3 seconds for a short message, longer for a long one, 8 at most', () => {
    expect(toastMs('Saved')).toBe(3000)
    expect(toastMs('x'.repeat(100))).toBe(7000)
    expect(toastMs('x'.repeat(400))).toBe(8000)
  })
  it('appears, and goes after its time', async () => {
    mount()
    act(() => show('Profile saved'))
    expect(screen.getByText('Profile saved')).toBeTruthy()
    await act(async () => { await vi.advanceTimersByTimeAsync(3100) })
    expect(screen.queryByText('Profile saved')).toBeNull()
  })
  it('keeps a long message on screen past 3 seconds', async () => {
    mount()
    const long = 'This message is long enough that it needs more time than a short one to be read properly.'
    act(() => show(long))
    await act(async () => { await vi.advanceTimersByTimeAsync(3500) })
    expect(screen.getByText(long)).toBeTruthy()
  })
  it('is read as one whole message by a screen reader', () => {
    mount()
    expect(screen.getByRole('status').getAttribute('aria-atomic')).toBe('true')
  })
})
