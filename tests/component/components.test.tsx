// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import Auth, { validate } from '../../src/pages/Auth'
import { Sheet } from '../../src/components/Sheet'
import { pinHtml } from '../../src/pages/MapPage'
import { ToastProvider, toastMs } from '../../src/components/Toast'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList; window.scrollTo = () => {} })
afterEach(cleanup)

const base = { name: 'Arun', email: 'a@b.in', phone: '9876543210', password: 'longenough', role: 'rider' as const, reg: 'TN07AB1234' }
describe('form validation', () => {
  it('accepts valid values', () => expect(validate('signup', base)).toEqual({}))
  it.each([['name', 'A'], ['email', 'x'], ['phone', '123'], ['password', 'short'], ['reg', 'nope']])('flags a bad %s', (k, v) => expect(Object.keys(validate('signup', { ...base, [k]: v }))).toEqual([k]))
  it('only needs a vehicle for riders', () => expect(validate('signup', { ...base, role: 'customer' as const, reg: '' })).toEqual({}))
  it('shows errors, marks fields invalid, and clears them on typing', async () => {
    render(<MemoryRouter><ToastProvider><Auth mode="signup" /></ToastProvider></MemoryRouter>)
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByText('Enter your full name.')).toBeTruthy()
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Full name'))) // the cursor lands on the first problem
    const email = screen.getByLabelText('Email')
    expect(email.getAttribute('aria-invalid')).toBe('true')
    await userEvent.type(email, 'a')
    expect(email.getAttribute('aria-invalid')).toBe('false')
  })
})

describe('password reset', () => {
  it('says so when there is no active reset session, and offers a new link', async () => {
    render(<MemoryRouter><ToastProvider><Auth mode="reset" /></ToastProvider></MemoryRouter>)
    expect(await screen.findByText(/reset link is not active/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ask for a new one' }).getAttribute('href')).toBe('/forgot')
  })
  it('puts the cursor on the first field with a problem', async () => {
    render(<MemoryRouter><ToastProvider><Auth mode="signup" /></ToastProvider></MemoryRouter>)
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Full name')))
  })
})

describe('bottom sheet', () => {
  const open = () => { const close = vi.fn(); render(<Sheet open onClose={close} label="Test"><p>Body</p></Sheet>); return close }
  const detent = () => screen.getByRole('dialog').getAttribute('data-detent')
  it('opens at 60% and steps through all three detents', () => {
    open()
    expect(detent()).toBe('0.6')
    const grab = screen.getByRole('button', { name: 'Resize sheet' })
    fireEvent.click(grab); expect(detent()).toBe('0.92')
    fireEvent.click(grab); expect(detent()).toBe('0.3')
  })
  it('closes on Escape and the close button', () => {
    const close = open()
    fireEvent.keyDown(window, { key: 'Escape' }); fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(close).toHaveBeenCalledTimes(2)
  })
})

describe('toast time', () => {
  it('is 3 seconds for a short message, longer for a long one, 8 at most', () => {
    expect(toastMs('Saved')).toBe(3000)
    expect(toastMs('x'.repeat(80))).toBe(5600)
    expect(toastMs('x'.repeat(500))).toBe(8000)
  })
})

describe('pin states', () => {
  it.each(['me', 'connected', 'requested'] as const)('shows a %s dot', (s) => expect(pinHtml('Arun Raj', s, false)).toContain(`dot ${s}`))
  it('has no dot by default and pulses only when live', () => {
    expect(pinHtml('Arun Raj', 'none', false)).not.toContain('dot')
    expect(pinHtml('Arun Raj', 'none', false)).not.toContain('live')
    expect(pinHtml('Arun Raj', 'none', true)).toContain('pin live')
  })
  it('escapes names and rejects non-image photo values', () => {
    expect(pinHtml('<img x>', 'none', false)).not.toContain('<img')
    expect(pinHtml('A', 'none', false, 'javascript:alert(1)')).not.toContain('javascript:')
  })
})
