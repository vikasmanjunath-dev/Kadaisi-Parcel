// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Inbox } from 'lucide-react'
import { Avatar, Button, Chip, ConfirmButton, CopyButton, Empty, Group, Loading, Page, RequestButton, Row, Select, Switch, TextField, avatarGradient } from '../../src/components/ui'
import { ToastProvider } from '../../src/components/Toast'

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
describe('TextField', () => {
  it('names the box, marks it invalid and reads the reason with it', () => {
    const { rerender } = render(<TextField label="Email" />)
    const box = screen.getByLabelText('Email')
    expect(box.getAttribute('aria-invalid')).toBe('false')
    expect(box.hasAttribute('aria-describedby')).toBe(false)
    rerender(<TextField label="Email" error="Enter a valid email." />)
    expect(box.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(box.getAttribute('aria-describedby')!)?.textContent).toBe('Enter a valid email.')
  })
})
describe('Select', () => {
  it('connects each label to its own control', () => {
    render(<><Select label="From"><option>a</option></Select><Select label="To"><option>b</option></Select></>)
    expect(screen.getByLabelText('From')).not.toBe(screen.getByLabelText('To'))
    expect(screen.getByLabelText('From').id).not.toBe(screen.getByLabelText('To').id)
  })
})
describe('Switch', () => {
  it('reports on or off and asks to flip', async () => {
    const change = vi.fn()
    const { rerender } = render(<Switch label="On duty" checked={false} onChange={change} />)
    const sw = screen.getByRole('switch', { name: 'On duty' })
    expect(sw.getAttribute('aria-checked')).toBe('false')
    await userEvent.click(sw)
    expect(change).toHaveBeenLastCalledWith(true)
    rerender(<Switch label="On duty" checked onChange={change} />)
    await userEvent.click(sw)
    expect(change).toHaveBeenLastCalledWith(false)
  })
  it('does nothing while disabled', async () => {
    const change = vi.fn()
    render(<Switch label="On duty" checked={false} disabled onChange={change} />)
    await userEvent.click(screen.getByRole('switch'))
    expect(change).not.toHaveBeenCalled()
  })
})
describe('Chip', () => {
  it('carries its selection in aria-pressed', () => {
    const { rerender } = render(<Chip>bike</Chip>)
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('false')
    rerender(<Chip selected>bike</Chip>)
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true')
  })
})
describe('RequestButton', () => {
  it('acts once, then says Requested and stays still', async () => {
    const ask = vi.fn()
    const { rerender } = render(<RequestButton requested={false} onClick={ask} />)
    await userEvent.click(screen.getByRole('button', { name: 'Request pickup' }))
    rerender(<RequestButton requested onClick={ask} />)
    await userEvent.click(screen.getByRole('button', { name: 'Requested' }))
    expect(ask).toHaveBeenCalledOnce()
  })
})
describe('Avatar', () => {
  it('shows the photo with an empty description', () => {
    const { container } = render(<Avatar name="Asha Devi" src="data:image/png;base64,AAAA" />)
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('')
  })
  it('falls back to hidden initials on a steady colour', () => {
    const { container } = render(<Avatar name="Asha Devi" />)
    expect(container.textContent).toBe('AD')
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
    expect(avatarGradient('Asha Devi')).toBe(avatarGradient('Asha Devi'))
    expect(avatarGradient('Asha Devi')).toMatch(/^linear-gradient\(135deg, hsl\(\d+/)
  })
})
describe('Group', () => {
  it('adds a heading only when it has a title', () => {
    const { rerender } = render(<Group title="Account">x</Group>)
    expect(screen.getByRole('heading', { level: 2, name: 'Account' })).toBeTruthy()
    rerender(<Group>x</Group>)
    expect(screen.queryByRole('heading')).toBeNull()
  })
})
describe('Row', () => {
  it('is plain text without an action', () => {
    render(<Row title="Area" subtitle="Adyar" />)
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('keeps its trailing control outside its own button', async () => {
    const open = vi.fn(), remove = vi.fn()
    render(<Row title="Ravi" onClick={open} trailing={<button onClick={remove}>Unblock</button>} />)
    await userEvent.click(screen.getByRole('button', { name: 'Unblock' }))
    expect(remove).toHaveBeenCalledOnce()
    expect(open).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Ravi' }))
    expect(open).toHaveBeenCalledOnce()
  })
})
describe('Loading', () => {
  it('is one status with the asked number of hidden bars', () => {
    render(<Loading rows={5} />)
    const status = screen.getByRole('status', { name: 'Loading' })
    expect(status.querySelectorAll('[aria-hidden="true"]')).toHaveLength(5)
  })
})
describe('Empty', () => {
  it('shows the title as a heading and the action under it', () => {
    render(<Empty icon={Inbox} title="No parcels yet" text="Book your first one." action={<button>Book</button>} />)
    expect(screen.getByRole('heading', { name: 'No parcels yet' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Book' })).toBeTruthy()
  })
})
describe('Page', () => {
  it('has one heading, a hidden copy in the bar and a tab title', () => {
    render(<MemoryRouter><Page title="Dashboard">body</Page></MemoryRouter>)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getAllByText('Dashboard')[0].getAttribute('aria-hidden')).toBe('true')
    expect(document.title).toBe('Dashboard · Kadaisi Parcel')
  })
  it('gives log in and sign up the brand bar with ways out', () => {
    render(<MemoryRouter><Page gate title="Log in">form</Page></MemoryRouter>)
    const nav = screen.getByRole('navigation', { name: 'Site' })
    expect(within(nav).getByRole('link', { name: 'Pricing' }).getAttribute('href')).toBe('/pricing')
    expect(within(nav).getByRole('link', { name: 'Support' }).getAttribute('href')).toBe('/support')
  })
})
describe('CopyButton', () => {
  const show = () => render(<ToastProvider><CopyButton value="KP0000000001" what="Tracking number" /></ToastProvider>)
  it('copies the value and says so on the button', async () => {
    const user = userEvent.setup()
    show()
    await user.click(screen.getByRole('button', { name: 'Copy tracking number' }))
    expect(await navigator.clipboard.readText()).toBe('KP0000000001')
    expect(screen.getByRole('button', { name: 'Tracking number copied' })).toBeTruthy()
  })
  it('shows the value itself when it cannot copy', async () => {
    const user = userEvent.setup()
    show()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    await user.click(screen.getByRole('button', { name: 'Copy tracking number' }))
    expect(await screen.findByText('Could not copy. Tracking number: KP0000000001')).toBeTruthy()
  })
})
describe('ConfirmButton', () => {
  const show = (yes = vi.fn()) => { render(<ConfirmButton label="Cancel parcel" question="Cancel this parcel?" yes="Cancel it" onConfirm={yes} />); return yes }
  it('acts only on the answer, not on the first press', async () => {
    const yes = show()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel parcel' }))
    expect(yes).not.toHaveBeenCalled()
    expect(screen.getByRole('group', { name: 'Cancel parcel' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel it' }))
    expect(yes).toHaveBeenCalledOnce()
  })
})
describe('ConfirmButton with a keyboard', () => {
  it('starts on Keep it and returns to where it was', async () => {
    const yes = vi.fn()
    render(<ConfirmButton label="Block" question="Block this rider?" yes="Block them" onConfirm={yes} />)
    await userEvent.click(screen.getByRole('button', { name: 'Block' }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep it' }))
    await userEvent.keyboard('{Escape}')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Block' }))
    expect(yes).not.toHaveBeenCalled()
  })
})
