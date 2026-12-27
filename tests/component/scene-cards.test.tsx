// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { HomeBeat } from '../../src/components/scene-beats'
import { SEND_STEPS } from '../../src/content/site'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

const wrap = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>)
const rows = () => screen.getAllByRole('listitem').map((li) => li.textContent)

describe('booking card', () => {
  it('lists each step in order and links to How it works', () => {
    wrap(<HomeBeat />)
    expect(rows()).toHaveLength(SEND_STEPS.length)
    SEND_STEPS.forEach(([title], i) => expect(rows()[i]).toContain(title))
    expect(screen.getByRole('link', { name: /How it works/ }).getAttribute('href')).toBe('/how-it-works')
  })
})
