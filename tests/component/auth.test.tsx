// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import Auth from '../../src/pages/Auth'
import { ToastProvider } from '../../src/components/Toast'
import { db } from '../../src/lib/api'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
afterEach(cleanup)

// plain functions replace the client's calls (a spy keeps a rejected result without a handler)
const auth = db.auth as unknown as Record<string, (a: unknown) => Promise<unknown>>
const sent: unknown[] = []
const Where = () => <p data-testid="where">{useLocation().pathname}</p>
const show = (mode: 'login' | 'forgot') => render(<MemoryRouter><ToastProvider><Auth mode={mode} /><Where /></ToastProvider></MemoryRouter>)
const logIn = async () => {
  await userEvent.type(screen.getByLabelText('Email'), ' a@b.in ')
  await userEvent.type(screen.getByLabelText('Password'), 'longenough')
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
}

describe('log in', () => {
  it('marks the email as the username and the password as the current one', () => {
    show('login')
    expect(screen.getByLabelText('Email').getAttribute('autocomplete')).toBe('username')
    expect(screen.getByLabelText('Password').getAttribute('autocomplete')).toBe('current-password')
  })
  it('sends the trimmed email and goes to the app', async () => {
    auth.signInWithPassword = async (a) => { sent.push(a); return { error: null } }
    show('login')
    await logIn()
    expect(sent.at(-1)).toEqual({ email: 'a@b.in', password: 'longenough' })
    expect((await screen.findByTestId('where')).textContent).toBe('/app')
  })
  it('shows the server’s own words for a wrong password', async () => {
    auth.signInWithPassword = async () => ({ error: new Error('Invalid login credentials') })
    show('login')
    await logIn()
    expect((await screen.findByRole('alert')).textContent).toBe('Invalid login credentials')
  })
  it('explains a network failure in plain words', async () => {
    auth.signInWithPassword = async () => { throw new TypeError('Failed to fetch') }
    show('login')
    await logIn()
    expect((await screen.findByRole('alert')).textContent).toMatch(/check your internet/i)
  })
  it('does not call the server when a field is empty', async () => {
    const before = sent.length
    auth.signInWithPassword = async (a) => { sent.push(a); return { error: null } }
    show('login')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(screen.getByText('Enter a valid email address.')).toBeTruthy()
    expect(screen.getByText('Enter your password.')).toBeTruthy()
    expect(sent.length).toBe(before)
  })
})

describe('forgot password', () => {
  it('asks only for an email, and sends the reset link to the reset page', async () => {
    let args: unknown[] = []
    ;(db.auth as unknown as Record<string, unknown>).resetPasswordForEmail = async (...a: unknown[]) => { args = a; return { error: null } }
    show('forgot')
    expect(screen.queryByLabelText('Password')).toBeNull()
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.in')
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }))
    await screen.findByText(/reset link is on its way/i)
    expect(args[0]).toBe('a@b.in')
    expect(args[1]).toEqual({ redirectTo: `${location.origin}/reset` })
  })
})

describe('after logging in', () => {
  const at = (state?: unknown) => render(<MemoryRouter initialEntries={[{ pathname: '/login', state }]}><ToastProvider><Auth mode="login" /><Where /></ToastProvider></MemoryRouter>)
  const goes = async (state?: unknown) => {
    auth.signInWithPassword = async () => ({ data: {}, error: null })
    at(state); await logIn()
    return screen.getByTestId('where').textContent
  }
  afterEach(() => sessionStorage.clear())
  it('returns to the page that asked for the sign-in', async () => expect(await goes({ from: '/app/shipment/abc' })).toBe('/app/shipment/abc'))
  it('opens the booking form when a price was worked out first', async () => {
    sessionStorage.setItem('kp-quote', JSON.stringify({ from: 'Adyar', to: 'Porur', weight: '2', service: 'express' }))
    expect(await goes()).toBe('/app/book')
  })
  it('ignores a way back that leaves the app', async () => expect(await goes({ from: '//elsewhere.example' })).toBe('/app'))
})

describe('the password', () => {
  it('can be shown while typing and hidden again, and is hidden to begin with', async () => {
    show('login')
    const box = screen.getByLabelText('Password')
    expect(box.getAttribute('type')).toBe('password')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(box.getAttribute('type')).toBe('text')
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(box.getAttribute('type')).toBe('password')
  })
})
