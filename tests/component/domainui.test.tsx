// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const calls: { fn: string; args?: Record<string, unknown> }[] = []
let reply: (fn: string) => Promise<unknown> = async () => null
const app = { me: { consented_at: null as string | null }, userId: 'c1', data: { shipments: [], requests: [], people: new Map() }, refresh: async () => {}, reloadMe: async () => {}, setOnDuty: vi.fn(), setGhost: vi.fn(), duty: { on: false, ghost: false, position: null, error: '' } }
vi.mock('../../src/lib/session', async (orig) => ({ ...(await orig<object>()), useApp: () => app }))
vi.mock('../../src/lib/api', async (orig) => ({ ...(await orig<object>()), rpc: async (fn: string, args?: Record<string, unknown>) => { calls.push({ fn, args }); return reply(fn) } }))
import { Contact, DutyCard, Safety } from '../../src/components/domain-ui'
import { ConfirmButton } from '../../src/components/ui'
import { ToastProvider } from '../../src/components/Toast'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }
})
beforeEach(() => { calls.length = 0; reply = async () => null; app.me.consented_at = null; app.setOnDuty.mockClear() })
afterEach(cleanup)
const wrap = (ui: React.ReactNode) => render(<MemoryRouter><ToastProvider>{ui}</ToastProvider></MemoryRouter>)

describe('Contact', () => {
  it('offers to copy each detail, for a desktop where a call link does nothing', async () => {
    reply = async () => ({ phone: '9876543210', email: 'a@b.in' })
    wrap(<Contact userId="u2" />)
    await userEvent.click(screen.getByRole('button'))
    expect(await screen.findByRole('button', { name: 'Copy phone number' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copy email' })).toBeTruthy()
  })
  it('asks for the details only when pressed, then shows a call link and a mail link', async () => {
    reply = async () => ({ phone: '9876543210', email: 'a@b.in' })
    wrap(<Contact userId="u2" />)
    expect(calls).toHaveLength(0)
    await userEvent.click(screen.getByRole('button'))
    expect((await screen.findByRole('link', { name: '9876543210' })).getAttribute('href')).toBe('tel:+919876543210')
    expect(screen.getByRole('link', { name: 'a@b.in' }).getAttribute('href')).toBe('mailto:a@b.in')
    expect(calls[0]).toEqual({ fn: 'get_contact', args: { other: 'u2' } })
  })
  it('says so when nothing is shared, and also when the answer is empty', async () => {
    reply = async () => ({ phone: null, email: null })
    const { unmount } = wrap(<Contact userId="u2" />)
    await userEvent.click(screen.getByRole('button'))
    expect(await screen.findByText('No contact details shared.')).toBeTruthy()
    unmount()
    reply = async () => null
    wrap(<Contact userId="u2" />)
    await userEvent.click(screen.getByRole('button'))
    expect(await screen.findByText('No contact details shared.')).toBeTruthy()
  })
  it('shows the reason and stays pressable when it fails', async () => {
    reply = async () => { throw new Error('Not connected') }
    wrap(<Contact userId="u2" />)
    await userEvent.click(screen.getByRole('button'))
    expect(await screen.findByText('Not connected')).toBeTruthy()
    expect(screen.getByRole('button')).toBeTruthy()
  })
})

describe('Safety', () => {
  it('blocks only after the question, tells the page, and can be kept', async () => {
    const onBlocked = vi.fn()
    wrap(<Safety user={{ id: 'u2', full_name: 'Ravi Kumar' }} onBlocked={onBlocked} />)
    await userEvent.click(screen.getByRole('button', { name: 'Block' }))
    expect(screen.getByText(/Block Ravi Kumar\?/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Keep' }))
    expect(screen.queryByText(/Block Ravi Kumar\?/)).toBeNull()
    expect(calls).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Block' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirm block' }))
    await waitFor(() => expect(onBlocked).toHaveBeenCalledTimes(1))
    expect(calls[0]).toEqual({ fn: 'block_user', args: { other: 'u2' } })
  })
  it('does not leave the page when blocking fails', async () => {
    reply = async () => { throw new Error('Try later') }
    const onBlocked = vi.fn()
    wrap(<Safety user={{ id: 'u2', full_name: 'Ravi Kumar' }} onBlocked={onBlocked} />)
    await userEvent.click(screen.getByRole('button', { name: 'Block' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirm block' }))
    expect(await screen.findByText('Try later')).toBeTruthy()
    expect(onBlocked).not.toHaveBeenCalled()
  })
  it('sends a report with the reason and details, then closes the form', async () => {
    wrap(<Safety user={{ id: 'u2', full_name: 'Ravi Kumar' }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Report' }))
    await userEvent.selectOptions(screen.getByLabelText('Reason'), 'fraud')
    await userEvent.type(screen.getByLabelText('Details (optional)'), 'asked for money')
    await userEvent.click(screen.getByRole('button', { name: 'Send report' }))
    await waitFor(() => expect(screen.queryByLabelText('Reason')).toBeNull())
    expect(calls[0]).toEqual({ fn: 'report_user', args: { other: 'u2', reason: 'fraud', details: 'asked for money' } })
  })
})

describe('DutyCard', () => {
  it('goes on duty at once when location consent was already given', async () => {
    app.me.consented_at = '2026-01-01'
    wrap(<DutyCard />)
    await userEvent.click(screen.getByRole('switch', { name: 'Go on duty' }))
    expect(app.setOnDuty).toHaveBeenCalledWith(true)
  })
  it('explains what is shared first, and only goes on duty after "I agree"', async () => {
    wrap(<DutyCard />)
    await userEvent.click(screen.getByRole('switch', { name: 'Go on duty' }))
    expect(app.setOnDuty).not.toHaveBeenCalled()
    expect(await screen.findByText('Share your location?')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'I agree, go on duty' }))
    await waitFor(() => expect(app.setOnDuty).toHaveBeenCalledWith(true))
    expect(calls[0].fn).toBe('give_consent')
  })
  it('stays off duty when the person says "Not now"', async () => {
    wrap(<DutyCard />)
    await userEvent.click(screen.getByRole('switch', { name: 'Go on duty' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Not now' }))
    expect(app.setOnDuty).not.toHaveBeenCalled()
    expect(calls).toHaveLength(0)
  })
})

describe('ConfirmButton', () => {
  it('asks, and only the "yes" button does the thing', async () => {
    const go = vi.fn()
    wrap(<ConfirmButton label="Delete it" question="Really?" yes="Yes, delete" onConfirm={go} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete it' }))
    expect(screen.getByText('Really?')).toBeTruthy()
    expect(go).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))
    expect(go).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Delete it' })).toBeTruthy()
  })
  it('is kept by Escape and by "Keep it", and the first button gets the cursor back', async () => {
    const go = vi.fn()
    wrap(<ConfirmButton label="Delete it" question="Really?" yes="Yes, delete" onConfirm={go} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete it' }))
    expect(document.activeElement?.textContent).toBe('Keep it')
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByText('Really?')).toBeNull()
    expect(document.activeElement?.textContent).toBe('Delete it')
    await userEvent.click(screen.getByRole('button', { name: 'Delete it' }))
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(go).not.toHaveBeenCalled()
  })
  it('cannot be started while disabled', async () => {
    wrap(<ConfirmButton label="Delete it" question="Really?" yes="Yes" onConfirm={() => {}} disabled />)
    expect((screen.getByRole('button', { name: 'Delete it' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('the block question', () => {
  it('takes the cursor to the safe answer and closes on Escape', async () => {
    wrap(<Safety user={{ id: 'u2', full_name: 'Ravi' }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Block' }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: 'Confirm block' })).toBeNull()
    expect(calls).toHaveLength(0)
  })
})
