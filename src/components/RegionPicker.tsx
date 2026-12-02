import { useEffect, useState } from 'react'
import { REGIONS, chosen, type Region } from '../content/highway'

/** Over the highway shot: choose whose districts the boards beside the road name. The 3D road listens for `road:region`. */
export default function RegionPicker() {
  const [region, setRegion] = useState<Region>(chosen.region)
  useEffect(() => { chosen.region = region; dispatchEvent(new CustomEvent<Region>('road:region', { detail: region })) }, [region])
  return (
    <div role="group" aria-label="Districts on the highway boards" className="fixed bottom-6 right-14 z-30 flex items-center gap-1 rounded-full bg-black/55 p-1 text-[12px] font-semibold backdrop-blur">
      {REGIONS.map(({ id, label }) => (
        <button key={id} type="button" aria-pressed={region === id} onClick={() => setRegion(id)}
          className={`min-h-8 rounded-full px-3 transition-colors ${region === id ? 'bg-[#ffe08a] text-black' : 'text-[#f1e6c8] hover:bg-white/15'}`}>{label}</button>
      ))}
    </div>
  )
}
