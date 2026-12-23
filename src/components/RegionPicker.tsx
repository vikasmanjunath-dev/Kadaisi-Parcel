import { useEffect, useState } from 'react'
import { REGIONS, chosen, type Region } from '../content/highway'

/** Over the highway shot: choose whose districts the boards beside the road name. The 3D road listens for `road:region`. */
export default function RegionPicker({ under }: { under?: boolean }) {
  const [region, setRegion] = useState<Region>(chosen.region)
  useEffect(() => { chosen.region = region; dispatchEvent(new CustomEvent<Region>('road:region', { detail: region })) }, [region])
  return (
    <div role="group" aria-label="Districts on the highway boards" className={`${under ? 'max-sm:invisible' : ''} fixed bottom-6 right-14 z-30 flex items-center gap-1 whitespace-nowrap rounded-full max-sm:bottom-auto max-sm:left-1/2 max-sm:right-auto max-sm:top-[72px] max-sm:w-max max-sm:-translate-x-1/2 bg-black/55 p-1 text-caption font-semibold backdrop-blur`}>
      {REGIONS.map(({ id, label }) => (
        <button key={id} type="button" aria-pressed={region === id} onClick={() => setRegion(id)}
          className={`relative min-h-8 rounded-full px-3 transition-colors after:absolute after:-inset-y-1.5 after:inset-x-0 ${region === id ? 'bg-[#ffe08a] text-black' : 'text-[#f1e6c8] hover:bg-white/15'}`}>{label}</button>
      ))}
    </div>
  )
}
