// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ToastProvider, useToast } from '../../src/components/Toast'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

let say: (m: string) => void
const Grab = () => { say = useToast(); return null }

describe('a second message', () => {
  it('shows alone and lasts its own 3 seconds', async () => {
    vi.useFakeTimers()
    try {
      render(<ToastProvider><Grab /></ToastProvider>)
      act(() => say('Saved'))
      act(() => { vi.advanceTimersByTime(2500) })
      act(() => say('Copied'))
      act(() => { vi.advanceTimersByTime(2000) })
      expect(screen.getByRole('status').textContent).toContain('Copied')
      act(() => { vi.advanceTimersByTime(1500) })
      vi.useRealTimers()
      await waitFor(() => expect(screen.getByRole('status').textContent).toBe(''))
    } finally { vi.useRealTimers() }
  })
})
