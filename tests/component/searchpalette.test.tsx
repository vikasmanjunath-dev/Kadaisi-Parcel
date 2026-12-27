// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import SearchPalette, { searchEntries } from '../../src/components/SearchPalette'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
})
afterEach(cleanup)

const Where = () => <p data-testid="where">{useLocation().pathname}</p>
const open = () => { const close = vi.fn(); render(<MemoryRouter><SearchPalette onClose={close} /><Where /></MemoryRouter>); return close }
const box = () => screen.getByRole('combobox', { name: 'Search' })

describe('site search palette', () => {
  it('lists the main pages first and says how many', () => {
    open()
    expect(screen.getAllByRole('option').length).toBeGreaterThan(3)
    expect(screen.getByRole('status').textContent).toMatch(/^\d+ results$/)
  })
  it('opens the highlighted result on Enter and closes', async () => {
    const close = open()
    await userEvent.type(box(), 'pricing')
    await userEvent.keyboard('{Enter}')
    expect(screen.getByTestId('where').textContent).toBe('/pricing')
    expect(close).toHaveBeenCalled()
  })
  it('moves the highlight with the arrow keys and keeps it inside the list', async () => {
    open()
    await userEvent.type(box(), 'a')
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    expect(screen.getAllByRole('option')[0].getAttribute('aria-selected')).toBe('true')
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getAllByRole('option')[1].getAttribute('aria-selected')).toBe('true')
  })
  it('does not open a result when Enter ends a typed composition', () => {
    open()
    fireEvent.change(box(), { target: { value: 'pricing' } })
    fireEvent.keyDown(box(), { key: 'Enter', isComposing: true })
    expect(screen.getByTestId('where').textContent).toBe('/')
  })
  it('offers a tracking link for a full number, spaces allowed, and not for a partial one', async () => {
    open()
    await userEvent.type(box(), 'kp 0000 000001')
    expect(screen.getAllByRole('option')[0].textContent).toContain('Track KP0000000001')
    await userEvent.clear(box())
    await userEvent.type(box(), 'kp 0000')
    expect(screen.queryByText(/^Track KP/)).toBeNull()
  })
  it('says so when nothing matches, and that there are no results', async () => {
    open()
    await userEvent.type(box(), 'zzzzqq')
    expect(screen.getByText(/No page matches/)).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('No results')
  })
  it('declares an autocomplete list', () => {
    open()
    expect(box().getAttribute('aria-autocomplete')).toBe('list')
  })
})

describe('things to do', () => {
  it.each([['book', '/signup'], ['send', '/signup'], ['log in', '/login'], ['sign up', '/signup']])('finds "%s"', (q, to) => {
    expect(searchEntries(q).map((e) => e.to)).toContain(to)
  })
})
