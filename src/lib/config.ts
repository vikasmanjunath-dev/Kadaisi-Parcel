export const APP_NAME = 'Kadaisi Parcel'
const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {}
const DEFAULT_BOUNDS = [12.85, 13.23, 80.10, 80.32]
/** "min latitude, max latitude, min longitude, max longitude" as written in the environment; Chennai if it is not that. */
export function parseBounds(raw = ''): number[] {
  const parts = raw.split(',')
  const given = parts.map(Number)
  return given.length === 4 && parts.every((p) => p.trim() !== '') && given.every(Number.isFinite) && given[0] < given[1] && given[2] < given[3] ? given : DEFAULT_BOUNDS
}
const [minLat, maxLat, minLng, maxLng] = parseBounds(env.VITE_AREA_BOUNDS)
/** Real contact details; left blank until you set them. */
export const SUPPORT = { email: env.VITE_SUPPORT_EMAIL ?? '', phone: env.VITE_SUPPORT_PHONE ?? '' }
export const BOUNDS = { minLat, maxLat, minLng, maxLng }
export const AREAS: Record<string, { lat: number; lng: number }> = {
  'T. Nagar': { lat: 13.0418, lng: 80.2341 }, Adyar: { lat: 13.0012, lng: 80.2565 }, 'Anna Nagar': { lat: 13.085, lng: 80.2101 },
  Velachery: { lat: 12.9815, lng: 80.218 }, Mylapore: { lat: 13.0339, lng: 80.2619 }, Guindy: { lat: 13.0067, lng: 80.2206 },
  Porur: { lat: 13.0382, lng: 80.1565 }, Tambaram: { lat: 12.9249, lng: 80.1275 }, Perambur: { lat: 13.1143, lng: 80.2329 }, Egmore: { lat: 13.0732, lng: 80.2609 },
}
export const VEHICLES = ['bike', 'auto', 'van', 'truck'] as const
export const TAGS = ['Fragile care', 'Documents', 'Food safe', 'Night shift', 'Heavy loads']
