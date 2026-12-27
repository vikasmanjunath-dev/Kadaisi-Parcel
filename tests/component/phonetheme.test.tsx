// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import PhoneTheme, { SCENES } from '../../src/components/PhoneTheme'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

beforeAll(() => {
  Element.prototype.animate = (() => ({ cancel() {}, pause() {}, play() {}, finish() {} })) as never // jsdom has no animations
})
beforeAll(() => { vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} }); vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }) })
const root = () => screen.getByTestId('phone-theme')

describe('phone map', () => {
  it('opens on the country view for the home scene', () => {
    render(<PhoneTheme scene="home" />)
    expect(root().getAttribute('data-scene')).toBe('home')
    expect(root().getAttribute('data-zoom')).toBe('country')
  })
})
describe('phone map scenes', () => {
  it('takes each scene name in turn on the same element', () => {
    const { rerender } = render(<PhoneTheme scene={SCENES[0]} />)
    const first = root()
    for (const scene of SCENES) {
      rerender(<PhoneTheme scene={scene} />)
      expect(root().getAttribute('data-scene')).toBe(scene)
    }
    expect(root()).toBe(first)
  })
})
describe('phone map for screen readers', () => {
  it('hides its drawings and has nothing to focus', () => {
    render(<PhoneTheme scene="home" />)
    for (const svg of root().querySelectorAll('svg')) expect(svg.closest('[aria-hidden="true"]')).toBeTruthy()
    expect(root().querySelectorAll('a[href], button, input, [tabindex]')).toHaveLength(0)
  })
})
