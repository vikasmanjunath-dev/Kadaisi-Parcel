// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import L from 'leaflet'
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
})
