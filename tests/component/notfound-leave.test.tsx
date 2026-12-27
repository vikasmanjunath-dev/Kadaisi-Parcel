// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import NotFound from '../../src/pages/NotFound'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

describe('leaving a missing page', () => {
  it('takes its noindex tag with it', () => {
    const { unmount } = render(<MemoryRouter><NotFound /></MemoryRouter>)
    expect(document.head.querySelector('meta[name="robots"]')).toBeTruthy()
    unmount()
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull()
  })
})
