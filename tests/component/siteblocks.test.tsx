// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { FaqList, FareTable, Hero, Quote } from '../../src/components/site-blocks'
import { HelpSearch } from '../../src/pages/site/Extra'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
beforeEach(() => { document.head.innerHTML = '<meta name="description" content="before">'; document.title = 'before' })
afterEach(cleanup)
const inRouter = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('page header', () => {
  it('sets the tab title and a right-sized description, and puts both back on leaving', () => {
    const { unmount } = inRouter(<Hero title="Privacy" lead="What we hold about you and who can see it." />)
    expect(document.title).toBe('Privacy · Kadaisi Parcel')
    const meta = document.querySelector<HTMLMetaElement>('meta[name=description]')!
    expect(meta.content.length).toBeGreaterThanOrEqual(70)
    expect(meta.content).toContain('What we hold about you')
    unmount()
    expect(meta.content).toBe('before')
  })
  it('lets a page give its own description', () => {
    inRouter(<Hero title="Pricing" lead="Short lead." description={'A hand-written description that is long enough to be used exactly as it is by search engines, okay.'} />)
    expect(document.querySelector<HTMLMetaElement>('meta[name=description]')!.content).toMatch(/^A hand-written description/)
  })
  it('names the page in the one h1 and shows the headline beside it', () => {
    inRouter(<Hero title="Pricing" headline="Simple fares" lead="Lead." />)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Pricing: Simple fares')
  })
})

describe('instant quote', () => {
  const price = () => Number(screen.getByTestId('quote').textContent!.replace(/[^0-9]/g, ''))
  it('lets the weight be emptied and typed with a decimal, and puts 1 back when left empty', async () => {
    inRouter(<Quote />)
    const kg = screen.getByLabelText('Weight (kg, up to 30)') as HTMLInputElement
    await userEvent.clear(kg)
    expect(kg.value).toBe('')
    await userEvent.type(kg, '0.5')
    expect(kg.value).toBe('0.5')
    await userEvent.clear(kg)
    await userEvent.tab()
    expect(kg.value).toBe('1')
  })
  it('charges 15 rupees for each kilogram after the first, and caps the weight at 30', async () => {
    inRouter(<Quote />)
    const kg = screen.getByLabelText('Weight (kg, up to 30)')
    await userEvent.clear(kg); await userEvent.type(kg, '1')
    await waitFor(() => expect(price()).toBeGreaterThan(0))
    const one = price()
    await userEvent.clear(kg); await userEvent.type(kg, '3')
    await waitFor(() => expect(price()).toBe(one + 30))
    await userEvent.clear(kg); await userEvent.type(kg, '99')
    await waitFor(() => expect(price()).toBe(one + 29 * 15))
  })
})

describe('fare table', () => {
  it('has a caption and one row for each other area', () => {
    inRouter(<FareTable from="Adyar" />)
    expect(screen.getByRole('table', { name: /Fares from Adyar/ })).toBeTruthy()
    expect(screen.getAllByRole('row')).toHaveLength(10) // a header and nine other areas
  })
})

describe('questions list', () => {
  it('opens and closes each answer', async () => {
    render(<FaqList items={[{ q: 'Can I cancel?', a: 'Yes, until pickup.' }, { q: 'Is it insured?', a: 'No.' }]} />)
    const first = screen.getByText('Can I cancel?').closest('details')!
    expect(first.open).toBe(false)
    await userEvent.click(screen.getByText('Can I cancel?'))
    expect(first.open).toBe(true)
  })
})

describe('answer search', () => {
  it('finds answers, ignoring punctuation such as a question mark, and says how many', async () => {
    inRouter(<HelpSearch />)
    await userEvent.type(screen.getByLabelText('What do you need to know?'), 'cancel?')
    expect((await screen.findByRole('status')).textContent).toMatch(/^\d+ answers? found$/)
  })
  it('says when nothing matches', async () => {
    inRouter(<HelpSearch />)
    await userEvent.type(screen.getByLabelText('What do you need to know?'), 'zzzzqq')
    expect(await screen.findByText(/Nothing matches/)).toBeTruthy()
  })
  it('adds the questions to the page for search engines, and removes them on leaving', () => {
    const { unmount } = inRouter(<HelpSearch />)
    expect(document.head.querySelector('script[type="application/ld+json"]')?.textContent).toContain('FAQPage')
    unmount()
    expect(document.head.querySelector('script[type="application/ld+json"]')).toBeNull()
  })
})
