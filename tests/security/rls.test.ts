import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { anon, book, cleanup, goLive, newUser, sql, type User } from '../helpers'
import { quotePaise } from '../../src/lib/domain'
import { AREAS } from '../../src/lib/config'

let c: User, c2: User, r: User, r2: User, shipment: string, request: string
beforeAll(async () => {
  c = await newUser('customer'); c2 = await newUser('customer'); r = await newUser('rider'); r2 = await newUser('rider')
  await goLive(r); await goLive(r2)
  shipment = (await book(c)).data
})
afterAll(cleanup)

describe('private data', () => {
  it('delivery codes are four digits from the cryptographic generator', () => {
    expect(sql(`select otp from shipment_secrets where shipment_id = '${shipment}'`)).toMatch(/^\d{4}$/)
    // a supplied value is replaced by the trigger
    expect(sql(`begin; update shipment_secrets set otp = otp; delete from shipment_secrets where shipment_id = '${shipment}'; insert into shipment_secrets (shipment_id, otp) values ('${shipment}', 'zzzz') returning otp; rollback`)).toMatch(/\b\d{4}\b/)
  })
  it('cannot read another user’s phone, email or vehicle number', async () => {
    const { data } = await c.db.from('private_contacts').select('*').eq('id', r.id)
    expect(data).toEqual([])
  })
  it('profiles expose no contact columns', async () => {
    const { data } = await c.db.from('profiles').select('*').eq('id', r.id).single()
    expect(Object.keys(data!).join()).not.toMatch(/phone|email|vehicle_reg/)
  })
  it('anonymous visitors cannot list anything', async () => {
    for (const t of ['profiles', 'shipments', 'private_contacts', 'presence', 'shipment_secrets']) {
      const { data, error } = await anon().from(t).select('*')
      expect(error ?? data).not.toEqual(expect.arrayContaining([expect.anything()]))
      expect(data ?? []).toEqual([])
    }
  })
  it('other users cannot see a shipment, its addresses or its code', async () => {
    for (const u of [c2, r]) {
      for (const t of ['shipments', 'shipment_contacts', 'shipment_secrets', 'shipment_events']) {
        const { data } = await u.db.from(t).select('*').eq(t === 'shipments' ? 'id' : 'shipment_id', shipment)
        expect(data, t).toEqual([])
      }
    }
  })
  it('public tracking returns status only', async () => {
    const { data: s } = await c.db.from('shipments').select('awb').eq('id', shipment).single()
    const { data } = await anon().rpc('track', { code: s!.awb.toLowerCase() })
    expect(data.status).toBe('booked')
    expect(JSON.stringify(data)).not.toMatch(/Test Street|Receiver|9000000001|price/)
  })
  it('server price matches the client quote', async () => {
    const { data } = await c.db.from('shipments').select('price_paise').eq('id', shipment).single()
    expect(data!.price_paise).toBe(quotePaise(AREAS.Adyar, AREAS.Porur, 2, 'express'))
  })
})

describe('forgery', () => {
  it('rejects direct writes to requests, shipments and presence', async () => {
    expect((await c2.db.from('pickup_requests').insert({ shipment_id: shipment, customer_id: c.id, rider_id: r.id })).error).toBeTruthy()
    expect((await c.db.from('shipments').update({ price_paise: 100 }).eq('id', shipment)).error).toBeTruthy()
    expect((await c.db.from('presence').upsert({ user_id: r.id, lat: 13, lng: 80.2 })).error).toBeTruthy()
    expect((await r2.db.from('presence').update({ lat: 13.1 }).eq('user_id', r.id)).error).toBeTruthy()
    expect((await r2.db.from('presence').delete().eq('user_id', r.id)).error).toBeTruthy()
  })
  it('cannot request for someone else’s shipment', async () => {
    expect((await c2.db.rpc('request_pickup', { shipment, rider: r.id })).error?.message).toMatch(/not open/)
  })
  it('cannot change another profile', async () => {
    await c2.db.from('profiles').update({ full_name: 'Hacked' }).eq('id', r.id)
    expect(sql(`select full_name from profiles where id = '${r.id}'`)).toBe('Test Rider')
  })
  it('cannot change role', async () => {
    expect((await c.db.from('profiles').update({ role: 'rider' }).eq('id', c.id)).error).toBeTruthy()
  })
  it('customers cannot publish a location', async () => {
    await c.db.rpc('give_consent')
    expect((await c.db.rpc('set_presence', { lat: 13, lng: 80.2 })).error?.message).toMatch(/Only riders/)
  })
  it('riders need consent first', async () => {
    const fresh = await newUser('rider')
    expect((await fresh.db.rpc('set_presence', { lat: 13, lng: 80.2 })).error?.message).toMatch(/consent/)
  })
})

describe('presence rules', () => {
  it('rounds on the server and keeps one row', async () => {
    await goLive(r, 13.00123456, 80.25654321); await goLive(r, 13.00229999, 80.25654321)
    expect(sql(`select count(*)::text || ' ' || min(lat) || ' ' || min(lng) from presence where user_id = '${r.id}'`)).toBe('1 13.0023 80.2565')
  })
  it('drops positions outside the service area', async () => {
    expect((await goLive(r, 19.07, 72.87)).data).toBe(false)
    expect(sql(`select count(*) from presence where user_id = '${r.id}'`)).toBe('0')
    await goLive(r)
  })
  it('hides stale and ghost riders', async () => {
    const seen = async () => (await c.db.from('presence').select('user_id').eq('user_id', r.id)).data!.length
    expect(await seen()).toBe(1)
    sql(`update presence set heartbeat_at = now() - interval '4 minutes' where user_id = '${r.id}'`)
    expect(await seen()).toBe(0)
    await r.db.rpc('set_presence', { lat: 13, lng: 80.2, ghost: true })
    expect(await seen()).toBe(0)
    await goLive(r)
  })
})

describe('request lifecycle', () => {
  it('sends once, only the target rider can answer', async () => {
    const sent = await c.db.rpc('request_pickup', { shipment, rider: r.id })
    expect(sent.error).toBeNull(); request = sent.data
    expect((await c.db.rpc('request_pickup', { shipment, rider: r.id })).error?.message).toMatch(/Already/)
    expect((await r2.db.rpc('respond_request', { request, accept: true })).error).toBeTruthy()
    expect((await c.db.rpc('respond_request', { request, accept: true })).error).toBeTruthy()
    // while it waits, the parcel row is visible to the rider who was asked and to no other rider or sender
    const sees = async (who: typeof r) => (await who.db.from('shipments').select('id').eq('id', shipment)).data?.length
    expect([await sees(c), await sees(r), await sees(r2), await sees(c2)]).toEqual([1, 1, 0, 0])
  })
  it('hides addresses and contacts until accepted', async () => {
    expect((await r.db.from('shipment_contacts').select('*').eq('shipment_id', shipment)).data).toEqual([])
    expect((await c.db.rpc('get_contact', { other: r.id })).data).toBeNull()
    // B-030: the rider loses the addresses and receiver details too; the customer keeps them
    expect((await r.db.from('shipment_contacts').select('*').eq('shipment_id', shipment)).data).toEqual([])
    expect((await c.db.from('shipment_contacts').select('*').eq('shipment_id', shipment)).data).toHaveLength(1)
  })
  it('reveals only opted-in contacts after acceptance', async () => {
    expect((await r.db.rpc('respond_request', { request, accept: true })).error).toBeNull()
    expect((await c.db.rpc('get_contact', { other: r.id })).data).toEqual({ phone: r.phone, email: null })
    expect((await c2.db.rpc('get_contact', { other: r.id })).data).toBeNull()
    expect((await r.db.from('shipment_contacts').select('*').eq('shipment_id', shipment)).data).toHaveLength(1)
    expect((await r.db.from('shipment_secrets').select('*').eq('shipment_id', shipment)).data).toEqual([])
  })
  it('enforces status order and the delivery code', async () => {
    const go = (next_status: string, code?: string) => r.db.rpc('advance_shipment', { shipment, next_status, code })
    expect((await go('delivered', '0000')).error?.message).toMatch(/Illegal/)
    expect((await r2.db.rpc('advance_shipment', { shipment, next_status: 'picked_up' })).error).toBeTruthy()
    expect((await go('picked_up')).data).toBe('ok')
    expect((await c.db.rpc('cancel_shipment', { shipment })).error).toBeTruthy()
    expect((await c.db.rpc('delete_account')).error?.message).toMatch(/still on the way/)
    expect((await go('in_transit')).data).toBe('ok')
    const otp = (await c.db.from('shipment_secrets').select('otp').eq('shipment_id', shipment).single()).data!.otp
    expect((await go('delivered', otp === '0000' ? '1111' : '0000')).data).toBe('wrong_code')
    expect((await go('delivered', otp)).data).toBe('ok')
  })
  it('ends the connection and hides contacts after delivery', async () => {
    expect((await c.db.from('pickup_requests').select('status').eq('id', request).single()).data!.status).toBe('completed')
    expect((await c.db.rpc('get_contact', { other: r.id })).data).toBeNull()
    // B-030: the rider loses the addresses and receiver details too; the customer keeps them
    expect((await r.db.from('shipment_contacts').select('*').eq('shipment_id', shipment)).data).toEqual([])
    expect((await c.db.from('shipment_contacts').select('*').eq('shipment_id', shipment)).data).toHaveLength(1)
  })
  it('locks the code after 5 wrong tries', async () => {
    const s = (await book(c)).data
    const q = (await c.db.rpc('request_pickup', { shipment: s, rider: r.id })).data
    await r.db.rpc('respond_request', { request: q, accept: true })
    for (const next_status of ['picked_up', 'in_transit']) await r.db.rpc('advance_shipment', { shipment: s, next_status })
    for (let i = 0; i < 5; i++) await r.db.rpc('advance_shipment', { shipment: s, next_status: 'delivered', code: 'xxxx' })
    const otp = (await c.db.from('shipment_secrets').select('otp').eq('shipment_id', s).single()).data!.otp
    expect((await r.db.rpc('advance_shipment', { shipment: s, next_status: 'delivered', code: otp })).data).toBe('locked')
  })
  it('applies a 24 h cooldown after a decline', async () => {
    const s = (await book(c2)).data
    const q = (await c2.db.rpc('request_pickup', { shipment: s, rider: r.id })).data
    await r.db.rpc('respond_request', { request: q, accept: false })
    expect((await r.db.from('shipments').select('id').eq('id', s)).data).toEqual([]) // declined: the parcel is gone for them
    expect((await c2.db.rpc('request_pickup', { shipment: s, rider: r.id })).error?.message).toMatch(/24 hours/)
    sql(`update pickup_requests set responded_at = now() - interval '25 hours' where id = '${q}'`)
    expect((await c2.db.rpc('request_pickup', { shipment: s, rider: r.id })).error).toBeNull()
  })
  it('limits requests to 20 an hour', async () => {
    const u = await newUser('customer')
    const s = (await book(u)).data
    sql(`insert into pickup_requests (shipment_id, customer_id, rider_id, status) select '${s}', '${u.id}', '${r.id}', 'cancelled' from generate_series(1,20)`)
    expect((await u.db.rpc('request_pickup', { shipment: s, rider: r2.id })).error?.message).toMatch(/limit/)
  })
})

describe('block, report, delete', () => {
  it('blocked users cannot see or reach each other', async () => {
    const u = await newUser('customer'); const s = (await book(u)).data
    const q = (await u.db.rpc('request_pickup', { shipment: s, rider: r2.id })).data
    await r2.db.rpc('respond_request', { request: q, accept: true })
    await r2.db.rpc('block_user', { other: u.id })
    for (const [a, b] of [[u, r2], [r2, u]]) {
      expect((await a.db.from('profiles').select('id').eq('id', b.id)).data).toEqual([])
      expect((await a.db.from('pickup_requests').select('id').eq('id', q)).data).toEqual([])
      expect((await a.db.rpc('get_contact', { other: b.id })).data).toBeNull()
    }
    expect((await u.db.from('presence').select('user_id').eq('user_id', r2.id)).data).toEqual([])
    expect((await u.db.rpc('request_pickup', { shipment: s, rider: r2.id })).error?.message).toMatch(/not available/)
  })
  it('stores a report that only the reporter can read', async () => {
    expect((await c.db.rpc('report_user', { other: r.id, reason: 'safety', details: 'x' })).error).toBeNull()
    expect((await r.db.from('reports').select('*')).data).toEqual([])
  })
  it('account deletion removes all data', async () => {
    const u = await newUser('customer'); await book(u)
    expect((await u.db.rpc('delete_account')).error).toBeNull()
    expect(sql(`select (select count(*) from auth.users where id='${u.id}') + (select count(*) from profiles where id='${u.id}') + (select count(*) from private_contacts where id='${u.id}') + (select count(*) from shipments where customer_id='${u.id}')`)).toBe('0')
  })
})

describe('website enquiries', () => {
  const phone = `7${String(Date.now()).slice(-9)}`
  const send = (over: Record<string, string> = {}) => anon().rpc('submit_enquiry', { topic: 'Franchise', name: 'Test Person', phone, ...over })
  afterAll(() => { sql(`delete from enquiries where phone = '${phone}'`) })
  it('accepts a visitor message, then rate limits the same number', async () => {
    for (let i = 0; i < 3; i++) expect((await send()).error).toBeNull()
    expect((await send()).error?.message).toMatch(/Too many/)
    expect(sql(`select count(*) from enquiries where phone = '${phone}'`)).toBe('3')
  })
  it('rejects bad input', async () => {
    expect((await send({ phone: '12345' })).error).toBeTruthy()
    expect((await send({ phone: '6000000009', name: 'A' })).error).toBeTruthy()
  })
  it('cannot be read or written directly', async () => {
    for (const db of [anon(), c.db]) {
      expect((await db.from('enquiries').select('*')).error).toBeTruthy()
      expect((await db.from('enquiries').insert({ topic: 'xx', name: 'xx', phone: '6000000000' })).error).toBeTruthy()
    }
  })
})
