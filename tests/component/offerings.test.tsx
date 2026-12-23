// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { Badge, OfferingGrid, PlannedList } from '../../src/components/offerings'
import { OFFERINGS } from '../../src/content/services'

afterEach(cleanup)

describe('Badge', () => {
  it('says "Available now" for a live service and "Planned" for one that is not built yet', () => {
    const { rerender } = render(<Badge status="live" />)
    expect(screen.getByText('Available now')).toBeTruthy()
    rerender(<Badge status="planned" />)
    expect(screen.getByText('Planned')).toBeTruthy()
    expect(screen.queryByText('Available now')).toBeNull()
  })
})

describe('OfferingGrid', () => {
  it('shows every service as a link to its own page, with its badge and at most three features', () => {
    render(<MemoryRouter><OfferingGrid items={OFFERINGS} /></MemoryRouter>)
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(OFFERINGS.length)
    OFFERINGS.forEach((o, i) => {
      const link = links[i]
      expect(link.getAttribute('href')).toBe(`/services/${o.slug}`)
      expect(within(link).getByRole('heading', { name: o.name })).toBeTruthy()
      expect(within(link).getByText(o.status === 'live' ? 'Available now' : 'Planned')).toBeTruthy()
      expect(link.querySelectorAll('ul li').length).toBe(Math.min(o.features.length, 3))
    })
  })
  it('renders nothing but an empty list for no services', () => {
    const { container } = render(<MemoryRouter><OfferingGrid items={[]} /></MemoryRouter>)
    expect(container.querySelectorAll('li')).toHaveLength(0)
  })
})

describe('PlannedList', () => {
  const planned = OFFERINGS.filter((o) => o.status === 'planned')
  it('lists every planned service once, as a link to its own page, under its group', () => {
    render(<MemoryRouter><PlannedList items={planned} /></MemoryRouter>)
    expect(screen.getAllByRole('link').map((a) => a.getAttribute('href')).sort()).toEqual(planned.map((o) => `/services/${o.slug}`).sort())
    for (const o of planned) expect(within(screen.getByRole('heading', { name: o.group }).parentElement!).getByRole('link', { name: o.name })).toBeTruthy()
  })
  it('shows no group heading that has nothing under it', () => {
    render(<MemoryRouter><PlannedList items={planned.slice(0, 1)} /></MemoryRouter>)
    expect(screen.getAllByRole('heading')).toHaveLength(1)
  })
})
