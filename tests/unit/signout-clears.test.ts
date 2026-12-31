// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { favouriteIds, toggleFavourite } from '../../src/lib/favourites'
import { recentAwbs, rememberAwb } from '../../src/lib/recent'
import { signOut } from '../../src/lib/signOut'

vi.mock('../../src/lib/api', () => ({ db: { auth: { signOut: async () => ({ error: null }) } } }))

describe('signing out', () => {
  it('forgets what was kept on the device about riders and parcels', async () => {
    toggleFavourite('r1')
    rememberAwb('KP0000000001', 'booked')
    await signOut()
    expect(favouriteIds().size).toBe(0)
    expect(recentAwbs()).toEqual([])
  })
})
