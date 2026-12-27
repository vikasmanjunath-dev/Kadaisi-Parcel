// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { Segmented } from '../../src/components/ui'

afterEach(cleanup)
const Demo = () => {
  const [v, set] = useState<'a' | 'b' | 'c'>('a')
  return <Segmented label="Speed" value={v} onChange={set} options={[{ value: 'a', label: 'One' }, { value: 'b', label: 'Two' }, { value: 'c', label: 'Three' }]} />
}
const chosen = () => screen.getByRole('radio', { checked: true }).textContent

describe('segmented control', () => {
  it('has one Tab stop, on the chosen option', () => {
    render(<Demo />)
    expect(screen.getAllByRole('radio').map((r) => r.tabIndex)).toEqual([0, -1, -1])
  })
  it('moves with the arrows, wrapping round, and takes the focus with it', async () => {
    render(<Demo />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    expect(chosen()).toBe('Two')
    expect(document.activeElement?.textContent).toBe('Two')
    await userEvent.keyboard('{ArrowDown}{ArrowRight}')
    expect(chosen()).toBe('One')
    await userEvent.keyboard('{ArrowLeft}')
    expect(chosen()).toBe('Three')
  })
})
