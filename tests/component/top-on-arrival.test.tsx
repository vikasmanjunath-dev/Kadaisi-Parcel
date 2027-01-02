// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TopOnArrival } from '../../src/components/TopOnArrival'

const top = vi.fn()
beforeEach(() => { top.mockClear(); vi.stubGlobal('scrollTo', top) })
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

function Pages() {
  const nav = useNavigate()
  return <><TopOnArrival /><Link to="/signup">signup</Link><Link to="/pricing#fare">fare</Link><button onClick={() => nav(-1)}>back</button></>
}
const open = () => render(<MemoryRouter initialEntries={['/about']}><Pages /></MemoryRouter>)

describe('arriving on a page', () => {
  it('starts at the top after a link', () => {
    open(); fireEvent.click(screen.getByText('signup'))
    expect(top).toHaveBeenCalledWith(0, 0)
  })
  it('keeps the place on a first load, on back and for a link to a section', () => {
    open(); expect(top).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('fare')); expect(top).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('signup')); top.mockClear()
    fireEvent.click(screen.getByText('back')); expect(top).not.toHaveBeenCalled()
  })
})
