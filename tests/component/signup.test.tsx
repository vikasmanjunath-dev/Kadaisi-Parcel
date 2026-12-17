// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import Auth from '../../src/pages/Auth'
import { ToastProvider } from '../../src/components/Toast'
import { db } from '../../src/lib/api'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
afterEach(cleanup)

type SignUpArgs = { email: string; password: string; options: { data: Record<string, unknown> } }
const auth = db.auth as unknown as Record<string, (a: SignUpArgs) => Promise<unknown>>
let args: SignUpArgs | null = null
let reply: { data: { session: unknown }; error: Error | null } = { data: { session: null }, error: null }
beforeEach(() => { args = null; reply = { data: { session: null }, error: null }; auth.signUp = async (a) => { args = a; return reply } })

const Where = () => <p data-testid="where">{useLocation().pathname}</p>
const show = (url = '/signup') => render(<MemoryRouter initialEntries={[url]}><ToastProvider><Auth mode="signup" /><Where /></ToastProvider></MemoryRouter>)
const fillCommon = async () => {
  await userEvent.type(screen.getByLabelText('Full name'), '  Asha Devi ')
  await userEvent.type(screen.getByLabelText('Mobile number'), '+91 98765-43210')
  await userEvent.type(screen.getByLabelText('Email'), 'asha@example.in ')
  await userEvent.type(screen.getByLabelText('Password'), 'longenough')
}
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Create account' }))

describe('sign up', () => {
  it('sends a customer with a trimmed name and email and a ten-digit phone, then asks them to confirm by email', async () => {
    show()
    await fillCommon(); await submit()
    expect((await screen.findByTestId('where')).textContent).toBe('/login')
    expect(args!.email).toBe('asha@example.in')
    expect(args!.options.data).toMatchObject({ role: 'customer', full_name: 'Asha Devi', phone: '9876543210', area: 'Adyar' })
    expect(args!.options.data).not.toHaveProperty('vehicle_reg')
  })
  it('sends the vehicle for a rider, with the plate in capitals and no spaces', async () => {
    show('/signup?role=rider')
    await fillCommon()
    await userEvent.type(screen.getByLabelText('Vehicle registration'), 'tn 07 ab 1234')
    await submit()
    await screen.findByTestId('where')
    expect(args!.options.data).toMatchObject({ role: 'rider', vehicle_type: 'bike', vehicle_reg: 'TN07AB1234' })
  })
  it('goes straight to the app when the server returns a session', async () => {
    reply = { data: { session: { access_token: 'x' } }, error: null }
    show()
    await fillCommon(); await submit()
    await userEvent.click(await screen.findByTestId('where'))
    expect(screen.getByTestId('where').textContent).toBe('/app')
  })
  it('explains a vehicle number that is already registered, instead of the database error', async () => {
    reply = { data: { session: null }, error: new Error('Database error saving new user') }
    show('/signup?role=rider')
    await fillCommon()
    await userEvent.type(screen.getByLabelText('Vehicle registration'), 'TN07AB1234')
    await submit()
    expect((await screen.findByRole('alert')).textContent).toBe('That vehicle number is already registered.')
  })
  it('keeps what was typed and makes no request when the phone number is wrong', async () => {
    show()
    await userEvent.type(screen.getByLabelText('Full name'), 'Asha Devi')
    await userEvent.type(screen.getByLabelText('Mobile number'), '12345')
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.in')
    await userEvent.type(screen.getByLabelText('Password'), 'longenough')
    await submit()
    expect(screen.getByText('Enter a 10-digit mobile number.')).toBeTruthy()
    expect(args).toBeNull()
    expect((screen.getByLabelText('Full name') as HTMLInputElement).value).toBe('Asha Devi')
  })
})
