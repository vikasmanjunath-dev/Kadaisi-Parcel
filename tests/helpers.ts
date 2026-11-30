import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split('\n').filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
export const URL = env.VITE_SUPABASE_URL
export const KEY = env.VITE_SUPABASE_ANON_KEY
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(URL)) throw new Error('Tests only run against a local database')
export const PASSWORD = 'Parcel@123' // test value, same as supabase/seed.sql

export const sql = (q: string) => execFileSync('psql', ['postgresql://postgres:postgres@127.0.0.1:54322/postgres', '-qtAc', q]).toString().trim()
export const anon = () => createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } })
let n = 0
export const unique = () => `${Date.now().toString(36)}${n++}`
const digits = (len: number) => Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join('')

export type User = { db: SupabaseClient; id: string; email: string; phone: string }
export async function newUser(role: 'customer' | 'rider', name = role === 'rider' ? 'Test Rider' : 'Test Customer'): Promise<User> {
  const db = anon()
  const email = `t-${unique()}@example.test`
  const phone = `9${digits(9)}`
  const { data, error } = await db.auth.signUp({ email, password: PASSWORD, options: { data: { role, full_name: name, phone, area: 'Adyar', ...(role === 'rider' && { vehicle_type: 'bike', vehicle_reg: `TN${digits(2)}ZZ${digits(4)}` }) } } })
  if (error) throw error
  return { db, id: data.user!.id, email, phone }
}
export async function goLive(r: User, lat = 13.0012345, lng = 80.2565432) {
  await r.db.rpc('give_consent')
  return r.db.rpc('set_presence', { lat, lng })
}
export const book = (c: User) => c.db.rpc('create_shipment', {
  pickup_area: 'Adyar', pickup_address: '12 Test Street', pickup_lat: 13.0012, pickup_lng: 80.2565,
  drop_area: 'Porur', drop_address: '34 Sample Road', drop_lat: 13.0382, drop_lng: 80.1565,
  receiver_name: 'Receiver', receiver_phone: '9000000001', weight_kg: 2, service: 'express',
})
export const cleanup = () => sql("delete from auth.users where email like 't-%@example.test'")
