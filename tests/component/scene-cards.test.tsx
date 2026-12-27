// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { AreasBeat, HomeBeat, PriceBeat, PrivacyBeat, RiderBeat, WhoBeat } from '../../src/components/scene-beats'
import { CodePanel, TrackingPanel, VehiclePanel } from '../../src/components/scene-panels'
import { SAFETY, SEND_STEPS, SOLUTIONS, VEHICLE_GUIDE } from '../../src/content/site'
import { FLOW, SERVICES, STATUS_LABEL, rupees } from '../../src/lib/domain'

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
describe('fare card', () => {
  it('shows each speed with its base fare and a note that times are targets', () => {
    wrap(<PriceBeat />)
    for (const s of Object.values(SERVICES)) {
      expect(screen.getByText(`${s.label}: ${s.eta}`)).toBeTruthy()
      expect(screen.getByText(new RegExp(`From ${rupees(s.base)} plus`))).toBeTruthy()
    }
    expect(screen.getByText('Times are targets, not guarantees.')).toBeTruthy()
  })
})
describe('vehicle card', () => {
  it('has one row for each vehicle', () => {
    wrap(<RiderBeat />)
    expect(rows()).toHaveLength(VEHICLE_GUIDE.length)
    VEHICLE_GUIDE.forEach((v, i) => expect(rows()[i]).toContain(v.title))
  })
})
describe('follow card', () => {
  it('uses the app status labels, in the order a parcel passes them', () => {
    wrap(<AreasBeat />)
    FLOW.forEach((s, i) => expect(rows()[i]).toContain(STATUS_LABEL[s]))
  })
})
describe('safety card', () => {
  it('lists each statement and links to the safety page', () => {
    wrap(<PrivacyBeat />)
    expect(rows()).toHaveLength(SAFETY.length)
    expect(screen.getByRole('link', { name: /Read/ }).getAttribute('href')).toMatch(/^\//)
  })
})
describe('audience card', () => {
  it('has a row per solution under one heading', () => {
    wrap(<WhoBeat />)
    expect(rows()).toHaveLength(SOLUTIONS.length)
    expect(screen.getByRole('heading', { level: 2 })).toBeTruthy()
  })
})
describe('vehicle panel', () => {
  it('lists each vehicle with its description', () => {
    wrap(<VehiclePanel />)
    VEHICLE_GUIDE.forEach((v, i) => expect(rows()[i]).toBe(v.title + v.text))
  })
})
describe('tracking panel', () => {
  it('says it is an example and numbers the five steps', () => {
    wrap(<TrackingPanel />)
    expect(screen.getByText('Example parcel')).toBeTruthy()
    expect(rows()).toEqual(FLOW.map((s, i) => `${i + 1}${STATUS_LABEL[s]}`))
  })
})
describe('code panel', () => {
  it('speaks the spaced digits and hides the boxes', () => {
    const { container } = wrap(<CodePanel />)
    expect(screen.getByText('4 8 2 7').className).toBe('sr-only')
    expect([...container.querySelectorAll('span[aria-hidden="true"]')].map((b) => b.textContent).join('')).toBe('4827')
    expect(screen.getByText('Example delivery code')).toBeTruthy()
  })
})
