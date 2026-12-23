// The few React bindings the map page needs, directly on Leaflet (BSD-2).
import L from 'leaflet'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

const MapContext = createContext<L.Map | null>(null)
// only rendered inside MapContainer, which renders its children once the map exists
export const useMap = () => useContext(MapContext)!

export function MapContainer({ options, tiles, className, children }: { options: L.MapOptions; tiles: L.TileLayerOptions & { url: string }; className?: string; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<L.Map | null>(null)
  const first = useRef({ options, tiles }) // Leaflet reads these once
  useEffect(() => {
    const m = L.map(el.current!, first.current.options)
    const { url, ...rest } = first.current.tiles
    L.tileLayer(url, rest).addTo(m)
    setMap(m)
    return () => { setMap(null); m.remove() }
  }, [])
  return <div ref={el} className={className}>{map && <MapContext.Provider value={map}>{children}</MapContext.Provider>}</div>
}

export function useMarker(lat: number, lng: number, { icon, alt, zIndexOffset = 0, onSelect }: { icon: L.DivIcon; alt: string; zIndexOffset?: number; onSelect: () => void }) {
  const map = useMap()
  const ref = useRef<L.Marker | null>(null)
  const select = useRef(onSelect)
  select.current = onSelect
  const initial = useRef({ lat, lng, icon, alt })
  useEffect(() => {
    const { lat, lng, icon, alt } = initial.current
    const marker = L.marker([lat, lng], { icon, alt, keyboard: true }).addTo(map)
    marker.on('click', () => select.current())
    marker.on('keydown', (e) => { const k = (e as L.LeafletKeyboardEvent).originalEvent.key; if (k === 'Enter' || k === ' ') select.current() })
    ref.current = marker
    return () => { marker.remove(); ref.current = null }
  }, [map])
  useEffect(() => { ref.current?.setLatLng([lat, lng]) }, [lat, lng])
  useEffect(() => { ref.current?.setIcon(icon) }, [icon])
  useEffect(() => { ref.current?.setZIndexOffset(zIndexOffset) }, [zIndexOffset])
  return ref
}
