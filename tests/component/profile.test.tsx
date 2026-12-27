// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const me = { id: 'u1', role: 'customer', full_name: 'Asha Devi', area: 'Adyar', vehicle_type: null, tags: [] as string[], bio: '', photo: 'data:image/png;base64,AAAA', consented_at: null }
const app = { me, userId: 'u1', reloadMe: async () => {}, refresh: async () => {}, setOnDuty: () => {}, duty: { on: false, ghost: false, position: null, error: '' } }
const calls: { fn: string; args: unknown[] }[] = []
let contactsError: Error | null = null
let removeGate: Promise<void> = Promise.resolve()
vi.mock('../../src/lib/session', async (orig) => ({ ...(await orig<object>()), useApp: () => app }))
vi.mock('../../src/lib/api', async (orig) => ({
  ...(await orig<object>()),
  getContacts: async () => { if (contactsError) throw contactsError; return { email: 'a@b.in', phone: '9876543210', vehicle_reg: null, share_phone: false, share_email: false } },
  updateProfile: async (...a: unknown[]) => { calls.push({ fn: 'updateProfile', args: a }) },
  updateContacts: async (...a: unknown[]) => { calls.push({ fn: 'updateContacts', args: a }) },
  rpc: async (fn: string) => { calls.push({ fn, args: [] }); if (fn === 'delete_account') await removeGate; return [] },
}))
import Profile from '../../src/pages/Profile'
import { ToastProvider } from '../../src/components/Toast'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
beforeEach(() => { calls.length = 0; contactsError = null; removeGate = Promise.resolve(); app.me = { ...me } })
afterEach(cleanup)
const show = async () => { render(<MemoryRouter><ToastProvider><Profile /></ToastProvider></MemoryRouter>); await screen.findByLabelText('Mobile number') }
const leaving = () => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented }

describe('profile photo', () => {
  it('can be removed, and the button goes with it', async () => {
    await show()
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })
  it('has no Remove button when there is no photo', async () => {
    app.me = { ...me, photo: null as unknown as string }
    await show()
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })
})

describe('unsaved changes', () => {
  it('are refused on the box itself, which takes the cursor', async () => {
    await show()
    const box = screen.getByLabelText('Full name')
    await userEvent.clear(box); await userEvent.type(box, 'A')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(box.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText('Enter your name.')).toBeTruthy()
    await waitFor(() => expect(document.activeElement).toBe(box))
    expect(calls.filter((c) => c.fn !== 'my_blocks')).toHaveLength(0) // reading the blocked list is not a save
  })
  it('are not warned about when nothing changed', async () => {
    await show()
    expect(leaving()).toBe(false)
  })
  it('are warned about while the form differs, and not once the old value is typed back', async () => {
    await show()
    const name = screen.getByLabelText('Full name')
    await userEvent.type(name, 'x')
    expect(leaving()).toBe(true)
    await userEvent.type(name, '{Backspace}')
    expect(leaving()).toBe(false)
  })
  it('are warned about for the phone number too, and cleared by saving it', async () => {
    await show()
    const phone = screen.getByLabelText('Mobile number')
    await userEvent.clear(phone)
    await userEvent.type(phone, '98765 43211')
    expect(leaving()).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(calls.some((c) => c.fn === 'updateContacts')).toBe(true))
    expect(calls.find((c) => c.fn === 'updateContacts')!.args[1]).toMatchObject({ phone: '9876543211' })
    await waitFor(() => expect(leaving()).toBe(false))
    expect((screen.getByLabelText('Mobile number') as HTMLInputElement).value).toBe('9876543211')
  })
})

describe('contact details', () => {
  it('that fail to load can be tried again', async () => {
    contactsError = new Error('Failed to fetch')
    render(<MemoryRouter><ToastProvider><Profile /></ToastProvider></MemoryRouter>)
    const retry = await screen.findByRole('button', { name: 'Try again' })
    contactsError = null // the connection is back
    await userEvent.click(retry)
    expect(await screen.findByLabelText('Mobile number')).toBeTruthy()
  })
})

describe('delete account', () => {
  it('needs DELETE typed, with no capital-letter or autofill help, and cannot be started twice', async () => {
    await show()
    const box = screen.getByLabelText('Type DELETE to confirm')
    expect(box.getAttribute('autocapitalize')).toBe('characters')
    expect(box.getAttribute('autocomplete')).toBe('off')
    const button = screen.getByRole('button', { name: 'Delete my account' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    await userEvent.type(box, 'DELETE')
    expect(button.disabled).toBe(false)
    let release!: () => void
    removeGate = new Promise((r) => { release = r })
    fireEvent.click(button)
    await waitFor(() => expect((screen.getByRole('button', { name: 'Deleting…' }) as HTMLButtonElement).disabled).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: 'Deleting…' }))
    expect(calls.filter((c) => c.fn === 'delete_account')).toHaveLength(1)
    release()
  })
})

describe('signing out with no connection', () => {
  it('still signs this device out', async () => {
    const { db } = await import('../../src/lib/api')
    const scopes: unknown[] = []
    const out = vi.spyOn(db.auth, 'signOut').mockImplementation(async (o) => { scopes.push(o?.scope); return { error: o ? null : (new Error('Failed to fetch') as never) } })
    await show()
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    await waitFor(() => expect(scopes).toEqual([undefined, 'local']))
    out.mockRestore()
  })
})

describe('signing out while on duty', () => {
  it('takes the pin down while the session still exists', async () => {
    const { db } = await import('../../src/lib/api')
    const out = vi.spyOn(db.auth, 'signOut').mockImplementation(async () => { calls.push({ fn: 'signOut', args: [] }); return { error: null } })
    app.duty = { ...app.duty, on: true }; calls.length = 0
    await show()
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    await waitFor(() => expect(calls.map((c) => c.fn).filter((f) => f === 'go_off_duty' || f === 'signOut')).toEqual(['go_off_duty', 'signOut']))
    app.duty = { ...app.duty, on: false }; out.mockRestore()
  })
})
