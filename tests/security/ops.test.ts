// The operator scripts in RUNBOOK.md, run against the local database.
import { execFileSync } from 'node:child_process'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { book, cleanup, goLive, newUser, sql, type User } from '../helpers'

const DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
const run = (script: string, awb?: string) =>
  execFileSync('psql', [DB, '-qtA', '-v', 'ON_ERROR_STOP=1', ...(awb ? ['-v', `awb=${awb}`] : []), '-f', `scripts/ops/${script}.sql`]).toString().trim()
let c: User, r: User

async function onTheWay() {
  const shipment = (await book(c)).data as string
  const request = (await c.db.rpc('request_pickup', { shipment, rider: r.id })).data
  await r.db.rpc('respond_request', { request, accept: true })
  for (const next_status of ['picked_up', 'in_transit']) await r.db.rpc('advance_shipment', { shipment, next_status })
  return { shipment, awb: sql(`select awb from shipments where id = '${shipment}'`) }
}
const state = (shipment: string) => sql(`select s.status || '/' || (select status from pickup_requests where shipment_id = s.id) from shipments s where id = '${shipment}'`)

beforeAll(async () => { c = await newUser('customer'); r = await newUser('rider'); await goLive(r) })
afterAll(cleanup)

describe('operator runbook', () => {
  it('unlocks a locked code so the rider can finish', async () => {
    const { shipment, awb } = await onTheWay()
    const deliver = (code: string) => r.db.rpc('advance_shipment', { shipment, next_status: 'delivered', code })
    for (let i = 0; i < 5; i++) await deliver('xxxx')
    const otp = (await c.db.from('shipment_secrets').select('otp').eq('shipment_id', shipment).single()).data!.otp
    expect((await deliver(otp)).data).toBe('locked')
    expect(run('review')).toContain(awb)
    expect(run('unlock-code', awb)).toBe('unlocked')
    expect((await deliver(otp)).data).toBe('ok')
    expect(run('unlock-code', awb)).toBe('') // nothing to do once delivered
  })
  it('closes a parcel as delivered, ending the connection', async () => {
    const { shipment, awb } = await onTheWay()
    expect(run('close-delivered', awb)).toBe('delivered')
    expect(state(shipment)).toBe('delivered/completed')
    expect((await c.db.rpc('get_contact', { other: r.id })).data).toBeNull()
  })
  it('cancels a job the rider cannot finish, and leaves unknown numbers alone', async () => {
    const { shipment, awb } = await onTheWay()
    expect(run('cancel-stuck', 'KP0000000000')).toBe('')
    expect(run('cancel-stuck', awb)).toBe('cancelled')
    expect(state(shipment)).toBe('cancelled/cancelled')
    expect(run('close-delivered', awb)).toBe('')
  })
  it('removes only the enquiries of the number that asked', () => {
    const mine = `8${String(Date.now()).slice(-9)}`, other = `7${String(Date.now()).slice(-9)}`
    for (const p of [mine, other]) sql(`insert into enquiries (topic, name, phone, email, message) values ('General question', 'Ops Test', '${p}', '', '')`)
    const remove = execFileSync('psql', [DB, '-qtA', '-v', `phone=${mine}`, '-f', 'scripts/ops/delete-enquiries.sql']).toString().trim()
    expect(remove).toBe('deleted')
    expect(sql(`select string_agg(phone, ',') from enquiries where phone in ('${mine}', '${other}')`)).toBe(other)
    sql(`delete from enquiries where phone = '${other}'`)
  })
})
