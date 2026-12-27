// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { favouriteIds, toggleFavourite } from '../../src/lib/favourites'

beforeEach(() => localStorage.clear())

describe('favourite riders', () => {
  it('are starred and unstarred', () => {
    expect([...toggleFavourite('a')]).toEqual(['a'])
    toggleFavourite('b')
    expect([...toggleFavourite('a')]).toEqual(['b'])
    expect([...favouriteIds()]).toEqual(['b'])
  })
  it('read as none from damaged storage', () => {
    localStorage.setItem('kp-favourites', 'nope')
    expect(favouriteIds().size).toBe(0)
  })
})
