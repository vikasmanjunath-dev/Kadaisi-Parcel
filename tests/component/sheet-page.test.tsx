// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { Sheet } from '../../src/components/Sheet'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
afterEach(cleanup)
const Demo = () => {
  const [open, set] = useState(false)
  return <><button onClick={() => set(true)}>open</button><Sheet open={open} onClose={() => set(false)} label="Filters">inside</Sheet></>
}

describe('a sheet and the page behind it', () => {
  it('holds the page still while it covers the screen, and gives it back', async () => {
    render(<Demo />)
    await userEvent.click(screen.getByText('open'))
    expect(document.body.style.overflow).toBe('hidden')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(document.body.style.overflow).toBe(''))
  })
  it('returns the focus to the button that opened it', async () => {
    render(<Demo />)
    const opener = screen.getByText('open')
    await userEvent.click(opener)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(document.activeElement).toBe(opener))
  })
})
