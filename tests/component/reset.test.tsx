// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import Auth from '../../src/pages/Auth'
import { ToastProvider } from '../../src/components/Toast'
import { db } from '../../src/lib/api'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
afterEach(cleanup)

const auth = db.auth as unknown as Record<string, unknown>
let session: unknown = { user: { id: 'u1' } }
let sent: unknown[] = []
let reply: { error: Error | null } = { error: null }
beforeEach(() => {
  sent = []; session = { user: { id: 'u1' } }; reply = { error: null }
  auth.getSession = async () => ({ data: { session } })
  auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } })
  auth.updateUser = async (a: unknown) => { sent.push(a); return reply }
})
const Where = () => <p data-testid="where">{useLocation().pathname}</p>
const show = (mode: 'reset' | 'login') => render(
  <MemoryRouter initialEntries={['/x']}><ToastProvider><Routes><Route path="/x" element={<Auth mode={mode} />} /><Route path="*" element={<Where />} /></Routes></ToastProvider></MemoryRouter>)

describe('choose a new password', () => {
  it('asks only for the new password, and shows no "link is not active" notice with a live reset session', async () => {
    show('reset')
    expect(await screen.findByLabelText('New password')).toBeTruthy()
    expect(screen.queryByLabelText('Email')).toBeNull()
    expect(screen.queryByText(/reset link is not active/i)).toBeNull()
    expect(screen.getByLabelText('New password').getAttribute('autocomplete')).toBe('new-password')
  })
  it('refuses a short password without asking the server', async () => {
    show('reset')
    await userEvent.type(await screen.findByLabelText('New password'), 'short')
    await userEvent.click(screen.getByRole('button', { name: 'Save password' }))
    expect(screen.getByText('Use at least 8 characters.')).toBeTruthy()
    expect(sent).toHaveLength(0)
  })
  it('saves a good password, then goes to the app', async () => {
    show('reset')
    await userEvent.type(await screen.findByLabelText('New password'), 'a-long-enough-one')
    await userEvent.click(screen.getByRole('button', { name: 'Save password' }))
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/app'))
    expect(sent).toEqual([{ password: 'a-long-enough-one' }])
  })
  it('shows the server’s reason and stays on the page when it refuses', async () => {
    reply = { error: new Error('New password should be different from the old password.') }
    show('reset')
    await userEvent.type(await screen.findByLabelText('New password'), 'a-long-enough-one')
    await userEvent.click(screen.getByRole('button', { name: 'Save password' }))
    expect((await screen.findByRole('alert')).textContent).toBe('New password should be different from the old password.')
    expect(screen.queryByTestId('where')).toBeNull()
    expect((screen.getByRole('button', { name: 'Save password' }) as HTMLButtonElement).disabled).toBe(false)
  })
})

describe('someone already signed in', () => {
  it('is sent to the app from the log-in page', async () => {
    show('login')
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/app'))
  })
})
