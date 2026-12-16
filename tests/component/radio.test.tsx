// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { radioKeys } from '../../src/lib/radio'

afterEach(cleanup)
function Group() {
  const [v, set] = useState('a')
  return <div role="radiogroup" aria-label="Pick" onKeyDown={radioKeys}>{['a', 'b', 'c'].map((x) => <button key={x} type="button" role="radio" aria-checked={v === x} tabIndex={v === x ? 0 : -1} onClick={() => set(x)}>{x}</button>)}</div>
}
const checked = () => screen.getAllByRole('radio').find((r) => r.getAttribute('aria-checked') === 'true')?.textContent

describe('radio group keys', () => {
  it('moves forward and backward, wrapping at the ends', () => {
    render(<Group />)
    const press = (key: string) => fireEvent.keyDown(document.activeElement as HTMLElement, { key })
    screen.getByRole('radio', { name: 'a' }).focus()
    press('ArrowRight'); expect(checked()).toBe('b')
    press('ArrowDown'); expect(checked()).toBe('c')
    press('ArrowRight'); expect(checked()).toBe('a')
    press('ArrowLeft'); expect(checked()).toBe('c')
  })
  it('ignores other keys', () => {
    render(<Group />)
    screen.getByRole('radio', { name: 'a' }).focus()
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Tab' })
    expect(checked()).toBe('a')
  })
})
