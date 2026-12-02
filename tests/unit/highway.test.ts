import { describe, expect, it } from 'vitest'
import { REGIONS, boardSequence } from '../../src/content/highway'

describe('the highway boards', () => {
  it('name three towns on every board', () => {
    for (const { id } of REGIONS) for (const b of boardSequence(id)) expect(b.towns.every((t) => t.length > 2)).toBe(true)
  })
  it('keep each state to its own districts when one is chosen', () => {
    expect(new Set(boardSequence('ap').map((b) => b.state))).toEqual(new Set(['ANDHRA PRADESH']))
    expect(new Set(boardSequence('tn').map((b) => b.state))).toEqual(new Set(['TAMIL NADU']))
    expect(new Set(boardSequence('mh').map((b) => b.state))).toEqual(new Set(['MAHARASHTRA']))
  })
  it('show all three states, Bombay and the territories when nothing is chosen', () => {
    const all = boardSequence('all'), states = new Set(all.map((b) => b.state))
    for (const s of ['ANDHRA PRADESH', 'TAMIL NADU', 'MAHARASHTRA', 'UNION TERRITORIES']) expect(states.has(s)).toBe(true)
    expect(all.some((b) => b.towns.includes('MUMBAI (BOMBAY)'))).toBe(true)
    expect(all.some((b) => b.kind === 'territory')).toBe(true)
  })
})
