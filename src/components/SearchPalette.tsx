import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CornerDownLeft, Search } from 'lucide-react'
import { FOOTER, NAV } from '../content/site'
import { GUIDES } from '../content/library'
import { slugify } from '../content/services'
import { AREAS } from '../lib/config'
import { normalizeAwb, validAwb } from '../lib/domain'

type Entry = { to: string; label: string; group: string; keys: string }

const plain = (s: string) => s.toLowerCase().replace(/[.,?!'’]/g, '')

// every public page, built from the site's own content, so the list can never drift from the site
const ENTRIES: Entry[] = (() => {
  const out: Entry[] = []
  const add = (to: string, label: string, group: string, keys = '') => {
    const known = out.find((e) => e.to === to) // a second mention only adds words people may search by
    if (known) known.keys += ` ${plain(keys)}`
    else out.push({ to, label, group, keys: plain(`${label} ${group} ${keys}`) })
  }
  for (const n of NAV) add(n.to, n.label, 'Main pages')
  for (const c of FOOTER) for (const [to, label] of c.links) if (!to.includes('?') && !to.includes('#')) add(to, label, c.title)
  for (const a of Object.keys(AREAS)) add(`/areas/${slugify(a)}`, `Delivery in ${a}`, 'Areas we serve', 'chennai neighbourhood')
  for (const g of GUIDES) add(`/guides/${g.slug}`, g.title, 'Guides', g.summary)
  add('/signup', 'Book a parcel', 'Tools', 'send new booking sign up register create account')
  add('/login', 'Log in', 'Account', 'sign in my account dashboard')
  add('/track', 'Track a parcel', 'Tools', 'tracking number status where is my parcel')
  add('/pricing', 'Rate calculator', 'Tools', 'price fare cost how much rates')
  add('/support', 'Support and FAQ', 'Help', 'help question refund late damaged lost')
  return out
})()

export const searchEntries = (q: string, list: Entry[] = ENTRIES): Entry[] => {
  const words = plain(q).split(/\s+/).filter(Boolean)
  if (!words.length) return list.filter((e) => ['Main pages', 'Tools'].includes(e.group)).slice(0, 8)
  return list
    .map((e) => ({ e, s: words.every((w) => e.keys.includes(w)) ? words.reduce((t, w) => t + (plain(e.label).startsWith(w) ? 3 : plain(e.label).includes(w) ? 2 : 1), 0) : 0 }))
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 8).map((x) => x.e)
}

export default function SearchPalette({ onClose }: { onClose: () => void }) {
  const go = useNavigate()
  const box = useRef<HTMLDialogElement>(null)
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const results = useMemo(() => {
    const found = searchEntries(q)
    const awb = normalizeAwb(q)
    return validAwb(q) ? [{ to: `/track/${awb}`, label: `Track ${awb}`, group: 'Tracking', keys: '' }, ...found] : found
  }, [q])
  useEffect(() => { box.current?.showModal() }, [])
  useEffect(() => { document.getElementById(`pal-${i}`)?.scrollIntoView?.({ block: 'nearest' }) }, [i])
  const open = (e?: Entry) => { if (e) { go(e.to); onClose() } }

  return (
    <dialog ref={box} aria-label="Search the site" className="palette" onClose={onClose}
      onClick={(e) => { if (e.target === box.current) onClose() }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.max(0, Math.min(x + 1, results.length - 1))) }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(x - 1, 0)) }
        else if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); open(results[i]) }
      }}>
      <div className="flex items-center gap-3 border-b-[.5px] border-separator px-4">
        <Search size={18} className="text-label-2" aria-hidden />
        <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setI(0) }} placeholder="Search pages, areas, guides or a tracking number"
          className="h-14 w-full bg-transparent text-size-body text-label outline-none placeholder:text-label-2" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="palette-list" aria-activedescendant={results[i] ? `pal-${i}` : undefined} aria-label="Search" />
        <kbd className="hidden rounded border-[.5px] border-separator px-1.5 py-0.5 text-size-caption text-label-2 sm:block">Esc</kbd>
      </div>
      <p role="status" className="sr-only">{results.length ? `${results.length} ${results.length === 1 ? 'result' : 'results'}` : 'No results'}</p>
      <ul id="palette-list" role="listbox" aria-label="Results" className="max-h-[min(60vh,420px)] overflow-y-auto p-2">
        {results.map((r, n) => (
          <li key={r.to} id={`pal-${n}`} role="option" aria-selected={n === i} onMouseMove={() => setI(n)} onClick={() => open(r)}
            className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-control px-3 text-size-callout ${n === i ? 'bg-fill text-label' : 'text-label-2'}`}>
            <span className="flex-1 truncate">{r.label}</span>
            <span className="text-size-footnote text-label-2">{r.group}</span>
            {n === i ? <CornerDownLeft size={15} aria-hidden /> : <ArrowRight size={15} className="opacity-0" aria-hidden />}
          </li>
        ))}
        {!results.length && <li className="px-3 py-6 text-center text-size-subhead text-label-2">No page matches “{q}”. Try “price”, “track” or an area name.</li>}
      </ul>
    </dialog>
  )
}
