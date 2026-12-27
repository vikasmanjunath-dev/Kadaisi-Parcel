// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Button } from '../../src/components/ui'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

describe('Button', () => {
  it('leaves a form alone unless it is a submit button', async () => {
    const sent = vi.fn((e: React.FormEvent) => e.preventDefault())
    render(<form onSubmit={sent}><Button>Other</Button><Button type="submit">Send</Button></form>)
    await userEvent.click(screen.getByRole('button', { name: 'Other' }))
    expect(sent).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(sent).toHaveBeenCalledOnce()
  })
})
