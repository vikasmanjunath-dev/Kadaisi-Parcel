import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { anon, book, cleanup, newUser, sql, unique, type User } from '../helpers'

let c: User
beforeAll(async () => { c = await newUser('customer') })
afterAll(() => { cleanup(); sql("delete from client_errors where message like 'T-%'") })

const parcel = (key?: string) => ({
  pickup_area: 'Adyar', pickup_address: '12 Test Street', pickup_lat: 13.0012, pickup_lng: 80.2565,
  drop_area: 'Porur', drop_address: '34 Sample Road', drop_lat: 13.0382, drop_lng: 80.1565,
  receiver_name: 'Receiver', receiver_phone: '9000000001', weight_kg: 2, service: 'express', ...(key ? { request_key: key } : {}),
})

describe('R-015: a retried booking', () => {
  it('books once for the same sender and key, again for a new key, and still works without one', async () => {
    const key = crypto.randomUUID()
    const [a, b] = await Promise.all([c.db.rpc('create_shipment', parcel(key)), c.db.rpc('create_shipment', parcel(key))])
    expect([a.error, b.error]).toEqual([null, null])
    expect(b.data).toBe(a.data)
    expect((await c.db.rpc('create_shipment', parcel(crypto.randomUUID()))).data).not.toBe(a.data)
    expect((await book(c)).error).toBeNull()
    const other = await newUser('customer')
    expect((await other.db.rpc('create_shipment', parcel(key))).data).not.toBe(a.data) // a key is only ever the sender's own
  })
  it('cannot be booked by a visitor', async () => {
    expect((await anon().rpc('create_shipment', parcel(crypto.randomUUID()))).error).not.toBeNull()
  })
})

describe('R-018: browser error reports', () => {
  it('drop emails, tokens and link parameters from the message itself', async () => {
    const tag = `T-${unique()}`
    await anon().rpc('log_client_error', { message: `${tag} a@b.example eyJhbGci.eyJzdWIi.sig https://x.example/p?token=secret#frag end`, path: '/', version: 'v' })
    expect(sql(`select message from client_errors where message like '${tag}%'`)).toBe(`${tag} # # https://x.example/p end`)
  })
  it('are stored without numbers or query strings and cannot be read back', async () => {
    const tag = `T-${unique()}`
    expect((await anon().rpc('log_client_error', { message: `${tag} failed for 9000000001`, path: '/track/KP0000000001?x=secret#y', version: 'v' })).error).toBeNull()
    expect(sql(`select message || '|' || path from client_errors where message like '${tag}%'`)).toBe(`${tag} failed for #|/track/#`)
    expect((await anon().from('client_errors').select('*')).data ?? []).toEqual([])
    expect((await c.db.from('client_errors').select('*')).data ?? []).toEqual([])
  })
  // no digits in the tag, so the number rules cannot touch it
  const word = () => `T-${unique().replace(/[0-9]/g, (d) => 'abcdefghij'[Number(d)])}`
  it('drop phone numbers however they are spaced, and keep line numbers', async () => {
    const tag = word()
    await anon().rpc('log_client_error', { message: `${tag} +91 98765 43210, (044) 2345-6789 line 12 col 5`, path: '/', version: 'v' })
    expect(sql(`select message from client_errors where message like '${tag}%'`)).toBe(`${tag} +#, (# line 12 col 5`)
  })
  it('are deleted after 30 days by a daily job, even when nothing new arrives', () => {
    const job = sql("select command from cron.job where jobname = 'client-errors-retention' and active")
    expect(job).toContain('delete from public.client_errors')
    sql("insert into client_errors (at, message, path, version) values (now() - interval '31 days', 'T-old', '/', 'v'), (now() - interval '29 days', 'T-recent', '/', 'v')")
    sql(job)
    expect(sql("select string_agg(message, ',') from client_errors where message in ('T-old', 'T-recent')")).toBe('T-recent')
  })
  it('are dropped, not queued, while another is being written, and a huge one is cut first', async () => {
    const tag = word(), DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
    // another session holds the writing lock for three seconds
    const holder = promisify(execFile)('psql', [DB, '-qtAc', "select pg_advisory_lock(hashtext('client_errors')); select pg_sleep(3)"])
    await new Promise((ok) => setTimeout(ok, 500))
    const from = Date.now()
    expect((await anon().rpc('log_client_error', { message: `${tag} queued`, path: '/', version: 'v' })).error).toBeNull()
    expect(Date.now() - from).toBeLessThan(2000)
    await holder
    expect(sql(`select count(*) from client_errors where message like '${tag}%'`)).toBe('0')
    const huge = Date.now()
    await anon().rpc('log_client_error', { message: `${tag} ${'a'.repeat(900_000)}@`, path: `/${'b'.repeat(100_000)}`, version: 'v' })
    expect(Date.now() - huge).toBeLessThan(3000)
    expect(sql(`select length(message) <= 300 and length(path) <= 120 from client_errors where message like '${tag}%'`)).toBe('t')
  })
  it('cannot be written directly, and stop after 100 in an hour', async () => {
    expect((await anon().from('client_errors').insert({ message: 'T-direct', path: '/', version: 'v' })).error).not.toBeNull()
    sql("insert into client_errors (message, path, version) select 'T-cap', '/', 'v' from generate_series(1, 100)")
    await anon().rpc('log_client_error', { message: 'T-over', path: '/', version: 'v' })
    expect(sql("select count(*) from client_errors where message = 'T-over'")).toBe('0')
    sql("delete from client_errors where message = 'T-cap'")
  })
})
