// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const reported: unknown[] = []
vi.mock('../../src/lib/report', () => ({ report: (e: unknown) => { reported.push(e) } }))
import ErrorBoundary from '../../src/components/ErrorBoundary'

const Boom = ({ fail }: { fail: boolean }) => { if (fail) throw new Error('chunk failed'); return <p>fine</p> }
beforeEach(() => { reported.length = 0; vi.spyOn(console, 'error').mockImplementation(() => {}) })
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('ErrorBoundary', () => {
  it('shows the page when nothing fails', () => {
    render(<ErrorBoundary><Boom fail={false} /></ErrorBoundary>)
    expect(screen.getByText('fine')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('replaces a failed page with a way out, and reports the fault once', () => {
    render(<ErrorBoundary><Boom fail /></ErrorBoundary>)
    expect(screen.getByRole('alert').textContent).toMatch(/Something went wrong/)
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('/')
    expect(reported).toHaveLength(1)
    expect((reported[0] as Error).message).toBe('chunk failed')
  })
})
