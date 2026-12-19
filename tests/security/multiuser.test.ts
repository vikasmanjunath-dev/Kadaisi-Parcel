import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { anon, book, cleanup, goLive, newUser, type User } from '../helpers'

// Many people at once: the rules that hold for one pair of users must hold when everyone acts in the same moment.
const CUSTOMERS = 10
let customers: User[] = [], riders: User[] = []
beforeAll(async () => {
  customers = await Promise.all(Array.from({ length: CUSTOMERS }, () => newUser('customer')))
  riders = await Promise.all(Array.from({ length: 5 }, () => newUser('rider')))
  await Promise.all(riders.map((r, i) => goLive(r, 13.0012345 + i * 1e-4, 80.2565432)))
}, 120_000)
afterAll(cleanup)

const awbOf = async (c: User, id: string) => (await c.db.from('shipments').select('awb').eq('id', id).single()).data!.awb as string
/** a parcel taken by one rider, moved to in_transit */
async function inTransit(c: User, r: User) {
  const id = (await book(c)).data as string
  const q = (await c.db.rpc('request_pickup', { shipment: id, rider: r.id })).data
  await r.db.rpc('respond_request', { request: q, accept: true })
  for (const next_status of ['picked_up', 'in_transit']) await r.db.rpc('advance_shipment', { shipment: id, next_status })
  return id
}

describe('ten customers booking at once', () => {
  it('each gets their own tracking number, and sees only their own parcel', async () => {
    const booked = await Promise.all(customers.map((c) => book(c)))
    expect(booked.every((b) => !b.error)).toBe(true)
    const awbs = await Promise.all(customers.map((c, i) => awbOf(c, booked[i].data)))
    expect(new Set(awbs).size).toBe(CUSTOMERS)
    const seen = await Promise.all(customers.map((c) => c.db.from('shipments').select('id')))
    seen.forEach((s, i) => expect(s.data!.map((x) => x.id)).toEqual([booked[i].data]))
  })
  it('a repeated tap books once, even when all the taps arrive together', async () => {
    const c = customers[0], key = crypto.randomUUID()
    const args = { pickup_area: 'Adyar', pickup_address: '12 Test Street', pickup_lat: 13.0012, pickup_lng: 80.2565, drop_area: 'Porur', drop_address: '34 Sample Road', drop_lat: 13.0382, drop_lng: 80.1565, receiver_name: 'Receiver', receiver_phone: '9000000001', weight_kg: 2, service: 'express', request_key: key }
    const before = (await c.db.from('shipments').select('id')).data!.length
    const taps = await Promise.all(Array.from({ length: 6 }, () => c.db.rpc('create_shipment', args)))
    expect(new Set(taps.map((t) => t.data)).size).toBe(1)
    expect((await c.db.from('shipments').select('id')).data!.length).toBe(before + 1)
  })
})

describe('booking input the page never sends', () => {
  it('area names stay short and plain, because a tracking number shows them to anyone', async () => {
    const c = customers[7]
    const args = { pickup_area: 'Adyar', pickup_address: '12 Test Street', pickup_lat: 13.0012, pickup_lng: 80.2565, drop_area: 'Porur', drop_address: '34 Sample Road', drop_lat: 13.0382, drop_lng: 80.1565, receiver_name: 'Receiver', receiver_phone: '9000000001', weight_kg: 2, service: 'express' }
    for (const bad of ['', 'x'.repeat(41), 'Adyar\nnext line', 'Ad\u0007yar']) {
      expect((await c.db.rpc('create_shipment', { ...args, pickup_area: bad })).error, JSON.stringify(bad).slice(0, 20)).toBeTruthy()
      expect((await c.db.rpc('create_shipment', { ...args, drop_area: bad })).error).toBeTruthy()
    }
    expect((await c.db.rpc('create_shipment', { ...args, pickup_area: 'T. Nagar', drop_area: 'x'.repeat(40) })).error).toBeNull()
  })
})

describe('riders and customers acting at the same moment', () => {
  it('only one of five identical status taps succeeds, and the parcel ends in the right place', async () => {
    const id = (await book(customers[1])).data as string
    const q = (await customers[1].db.rpc('request_pickup', { shipment: id, rider: riders[0].id })).data
    await riders[0].db.rpc('respond_request', { request: q, accept: true })
    const taps = await Promise.all(Array.from({ length: 5 }, () => riders[0].db.rpc('advance_shipment', { shipment: id, next_status: 'picked_up' })))
    expect(taps.filter((t) => t.data === 'ok')).toHaveLength(1)
    expect(taps.filter((t) => t.error)).toHaveLength(4)
    expect((await customers[1].db.from('shipments').select('status').eq('id', id).single()).data!.status).toBe('picked_up')
  })
  it('eight wrong codes together cannot get past the five-try lock', async () => {
    const id = await inTransit(customers[2], riders[1])
    const wrong = await Promise.all(Array.from({ length: 8 }, () => riders[1].db.rpc('advance_shipment', { shipment: id, next_status: 'delivered', code: 'xxxx' })))
    expect(wrong.filter((w) => w.data === 'wrong_code').length).toBeLessThanOrEqual(5)
    const otp = (await customers[2].db.from('shipment_secrets').select('otp').eq('shipment_id', id).single()).data!.otp
    expect((await riders[1].db.rpc('advance_shipment', { shipment: id, next_status: 'delivered', code: otp })).data).toBe('locked')
  })
  it('two customers asking the same rider for different parcels: both get an answer, nobody sees the other’s parcel', async () => {
    const [a, b] = await Promise.all([book(customers[3]), book(customers[4])])
    const asked = await Promise.all([customers[3].db.rpc('request_pickup', { shipment: a.data, rider: riders[2].id }), customers[4].db.rpc('request_pickup', { shipment: b.data, rider: riders[2].id })])
    expect(asked.every((x) => x.data || x.error)).toBe(true)
    const mine = (await riders[2].db.from('shipments').select('id')).data!.map((x) => x.id)
    expect(mine.every((id) => [a.data, b.data].includes(id))).toBe(true)
    expect((await customers[3].db.from('shipments').select('id').eq('id', b.data)).data).toEqual([])
  })
  it('a rider cannot take a parcel that another rider already holds', async () => {
    const id = await inTransit(customers[5], riders[3])
    expect((await riders[4].db.rpc('advance_shipment', { shipment: id, next_status: 'delivered', code: '0000' })).error).toBeTruthy()
    expect((await customers[5].db.from('shipments').select('status').eq('id', id).single()).data!.status).toBe('in_transit')
  })
})

describe('fifty people tracking one parcel while it moves', () => {
  it('every answer is a real status, never goes backwards for a watcher, and never leaks private fields', async () => {
    const c = customers[6], r = riders[0]
    const id = (await book(c)).data as string, awb = await awbOf(c, id)
    const order = ['booked', 'pickup_requested', 'accepted', 'picked_up', 'in_transit', 'delivered']
    const watchers = Array.from({ length: 50 }, () => anon())
    const seen: string[][] = watchers.map(() => [])
    let moving = true
    const poll = async (w: ReturnType<typeof anon>, i: number) => { while (moving) { const { data } = await w.rpc('track', { code: awb }); if (data) seen[i].push(data.status); await new Promise((x) => setTimeout(x, 15)) } }
    const polling = watchers.map(poll)
    const q = (await c.db.rpc('request_pickup', { shipment: id, rider: r.id })).data
    await r.db.rpc('respond_request', { request: q, accept: true })
    for (const next_status of ['picked_up', 'in_transit']) await r.db.rpc('advance_shipment', { shipment: id, next_status })
    const otp = (await c.db.from('shipment_secrets').select('otp').eq('shipment_id', id).single()).data!.otp
    expect((await r.db.rpc('advance_shipment', { shipment: id, next_status: 'delivered', code: otp })).data).toBe('ok')
    moving = false; await Promise.all(polling)
    for (const s of seen) {
      expect(s.length).toBeGreaterThan(0)
      const ranks = s.map((x) => order.indexOf(x)); expect(ranks.every((x) => x >= 0)).toBe(true)
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
    }
    const last = (await anon().rpc('track', { code: awb })).data
    expect(last.status).toBe('delivered')
    expect(JSON.stringify(last)).not.toMatch(/Test Street|Sample Road|Receiver|9000000001|price|otp|rider/i)
  }, 120_000)
  it('odd input in the tracking box gets the same empty answer, never an error', async () => {
    const odd = ['', '   ', 'KP', "KP' or '1'='1", "'; drop table shipments; --", '%', 'KP%', '_', 'K'.repeat(5000), 'கடைசி', '\u0000', 'KP\n0000000000', '<script>alert(1)</script>']
    const answers = await Promise.all(odd.map((code) => anon().rpc('track', { code })))
    // a NUL character cannot be stored by the database, so the database refuses it (the page never sends it: the number is checked first)
    answers.forEach((a, i) => { if (odd[i] !== '\u0000') expect(a.error, JSON.stringify(odd[i]).slice(0, 30)).toBeNull(); expect(a.data).toBeNull() })
    expect((await anon().rpc('track', { code: null as unknown as string })).data ?? null).toBeNull()
  })
  it('a made-up number answers the same for everyone, and nothing else', async () => {
    const answers = await Promise.all(Array.from({ length: 30 }, () => anon().rpc('track', { code: 'KP0000000000' })))
    expect(answers.every((a) => a.data === null && !a.error)).toBe(true)
  })
})
