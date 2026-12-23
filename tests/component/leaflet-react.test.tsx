// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import L from 'leaflet'
import { useEffect, useMemo } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MapContainer, useMarker } from '../../src/components/leaflet-react'

afterEach(cleanup)
const icon = L.divIcon({ className: 'pin-wrap', html: 'x' })
const Pin = ({ onSelect }: { onSelect: () => void }) => { useMarker(13.04, 80.23, { icon, alt: 'Ravi', onSelect }); return null }
const Map = ({ onSelect, pin = true }: { onSelect: () => void; pin?: boolean }) => (
  <MapContainer options={{ center: [13.04, 80.23], zoom: 13 }} tiles={{ url: 'data:,' }}>{pin && <Pin onSelect={onSelect} />}</MapContainer>
)

describe('leaflet bindings', () => {
  it('puts a marker on the map, selects it by click, and removes it', async () => {
    const onSelect = vi.fn()
    const view = render(<Map onSelect={onSelect} />)
    const marker = await waitFor(() => view.container.querySelector<HTMLElement>('.pin-wrap')!)
    expect(marker.tabIndex).toBe(0)
    fireEvent.click(marker)
    expect(onSelect).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(marker, { key: ' ' })
    expect(onSelect).toHaveBeenCalledTimes(2)
    view.rerender(<Map onSelect={onSelect} pin={false} />)
    expect(view.container.querySelector('.pin-wrap')).toBeNull()
  })

  it('moves, restyles and restacks the same marker when its props change, and tears the map down', async () => {
    const removed = vi.spyOn(L.Map.prototype, 'remove')
    const Moving = ({ lat, html, z }: { lat: number; html: string; z: number }) => {
      const own = useMemo(() => L.divIcon({ className: 'pin-wrap', html }), [html])
      const ref = useMarker(lat, 80.23, { icon: own, alt: 'Ravi', zIndexOffset: z, onSelect: () => {} })
      useEffect(() => { seen.push(ref.current!) })
      return null
    }
    const seen: L.Marker[] = []
    const at = (lat: number, html: string, z: number) => <MapContainer options={{ center: [13.04, 80.23], zoom: 13 }} tiles={{ url: 'data:,', className: 'muted' }}><Moving lat={lat} html={html} z={z} /></MapContainer>
    const view = render(at(13.04, 'a', 0))
    await waitFor(() => expect(seen.length).toBeGreaterThan(0))
    expect(view.container.querySelector('.leaflet-layer.muted')).toBeTruthy()
    view.rerender(at(13.05, 'b', 1000))
    const marker = seen.at(-1)!
    expect(marker).toBe(seen[0])
    expect(marker.getLatLng().lat).toBe(13.05)
    expect(marker.options.zIndexOffset).toBe(1000)
    expect(view.container.querySelectorAll('.pin-wrap')).toHaveLength(1)
    expect(view.container.querySelector('.pin-wrap')!.innerHTML).toBe('b')
    view.unmount()
    expect(removed).toHaveBeenCalledTimes(1)
  })
})
