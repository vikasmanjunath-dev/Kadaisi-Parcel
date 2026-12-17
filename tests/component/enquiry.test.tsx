// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// a plain function, not vi.fn(): the spy library leaves a rejected result it records without a handler
const calls: unknown[][] = []
let failure: Error | null = null
vi.mock('../../src/lib/api', () => ({ configured: true, rpc: async (...a: unknown[]) => { calls.push(a); if (failure) throw failure } }))
import EnquiryForm from '../../src/components/EnquiryForm'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList })
beforeEach(() => { calls.length = 0; failure = null })
afterEach(cleanup)

const fill = async (name = 'Asha', phone = '98765 43210') => {
  await userEvent.type(screen.getByLabelText('Your name'), name)
  await userEvent.type(screen.getByLabelText('Mobile number'), phone)
}
const send = () => userEvent.click(screen.getByRole('button', { name: 'Send' }))

describe('contact form', () => {
  it('names each problem and sends nothing', async () => {
    render(<EnquiryForm />)
    await send()
    expect(screen.getByText('Enter your name.')).toBeTruthy()
    expect(screen.getByText('Enter a 10-digit mobile number.')).toBeTruthy()
    expect(calls).toHaveLength(0)
  })
  it('accepts an empty email but not a broken one', async () => {
    render(<EnquiryForm />)
    await fill()
    await userEvent.type(screen.getByLabelText('Email (optional)'), 'nope')
    await send()
    expect(screen.getByText(/valid email address, or leave it empty/)).toBeTruthy()
    await userEvent.clear(screen.getByLabelText('Email (optional)'))
    await send()
    await waitFor(() => expect(calls).toHaveLength(1))
  })
  it('sends the cleaned phone number and a trimmed email, then confirms', async () => {
    render(<EnquiryForm topic="Careers" />)
    await fill('Asha', '+91 98765-43210')
    await userEvent.type(screen.getByLabelText('Email (optional)'), '  a@b.in ')
    await send()
    expect(await screen.findByText('Message received')).toBeTruthy()
    expect(calls[0][0]).toBe('submit_enquiry')
    expect(calls[0][1]).toMatchObject({ topic: 'Careers', phone: '9876543210', email: 'a@b.in', name: 'Asha' })
  })
  it('explains a network failure in plain words and keeps what was typed', async () => {
    failure = new TypeError('Failed to fetch')
    render(<EnquiryForm />)
    await fill()
    await send()
    expect((await screen.findByRole('alert')).textContent).toMatch(/check your connection/i)
    expect((screen.getByLabelText('Your name') as HTMLInputElement).value).toBe('Asha')
  })
  it('offers another message after one is sent, with an empty message box', async () => {
    render(<EnquiryForm />)
    await fill()
    await userEvent.type(screen.getByLabelText('Message (optional)'), 'Hello')
    await send()
    await userEvent.click(await screen.findByRole('button', { name: 'Send another message' }))
    expect((screen.getByLabelText('Message (optional)') as HTMLTextAreaElement).value).toBe('')
  })
  it('counts the characters left only when the message is nearly full', async () => {
    render(<EnquiryForm />)
    expect(screen.queryByText(/characters left/)).toBeNull()
    const box = screen.getByLabelText('Message (optional)')
    await userEvent.click(box)
    await userEvent.paste('x'.repeat(850))
    expect(screen.getByText('150 characters left')).toBeTruthy()
    expect(box.getAttribute('aria-describedby')).toBe('message-left')
  })
  it('follows a topic chosen elsewhere on the page without clearing the form', async () => {
    const { rerender } = render(<EnquiryForm topic="General question" />)
    await fill()
    rerender(<EnquiryForm topic="Franchise" />)
    expect((screen.getByLabelText('Topic') as HTMLSelectElement).value).toBe('Franchise')
    expect((screen.getByLabelText('Your name') as HTMLInputElement).value).toBe('Asha')
  })
})
