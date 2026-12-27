// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { radioKeys } from '../../src/lib/radio'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

describe('arrow keys at the ends', () => {
  it('goes from last to first and back with any arrow', () => {
    render(<div role="radiogroup" onKeyDown={radioKeys}><button role="radio" aria-checked="true">a</button><button role="radio" aria-checked="false">b</button></div>)
    const [a, b] = screen.getAllByRole('radio')
    b.focus()
    fireEvent.keyDown(b, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(a)
    fireEvent.keyDown(a, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(b)
  })
})
