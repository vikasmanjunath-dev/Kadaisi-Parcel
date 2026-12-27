// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import EnquiryForm from '../../src/components/EnquiryForm'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

let configured = true
let answer: () => Promise<void> = async () => {}
vi.mock('../../src/lib/api', () => ({ get configured() { return configured }, rpc: () => answer() }))
const fill = async () => {
  render(<EnquiryForm />)
  await userEvent.type(screen.getByLabelText('Your name'), 'Asha')
  await userEvent.type(screen.getByLabelText('Mobile number'), '9876543210')
}

describe('while sending', () => {
  it('disables the button and says so', async () => {
    let done = () => {}
    answer = () => new Promise<void>((r) => { done = r })
    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect((await screen.findByRole('button', { name: 'Sending…' }) as HTMLButtonElement).disabled).toBe(true)
    act(() => done())
    expect(await screen.findByText('Message received')).toBeTruthy()
    answer = async () => {}
  })
})
describe('without a server', () => {
  it('keeps the form and explains', async () => {
    configured = false
    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect((await screen.findByRole('alert')).textContent).toBe('The server is not configured.')
    expect((screen.getByLabelText('Your name') as HTMLInputElement).value).toBe('Asha')
    configured = true
  })
})
describe('a form with problems', () => {
  it('focuses the first invalid box', async () => {
    render(<EnquiryForm />)
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Your name')))
  })
})
