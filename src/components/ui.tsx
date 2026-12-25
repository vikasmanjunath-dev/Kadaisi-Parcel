import { Link } from 'react-router-dom'
import { useEffect, useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { AnimatePresence, m, useReducedMotion } from 'framer-motion'
import { Check, ChevronRight, Copy, type LucideIcon } from 'lucide-react'
import { initials } from '../lib/domain'
import { useToast } from './Toast'

export const springSnappy = { type: 'spring', stiffness: 500, damping: 35 } as const

// framer's SVG-only pathLength is missing from its target types
const drawCheck = { initial: { pathLength: 0 }, animate: { pathLength: 1 } } as unknown as Record<string, never>

type Variant = 'primary' | 'secondary' | 'destructive' | 'success'
const VARIANT: Record<Variant, string> = {
  primary: 'bg-[var(--blue-solid)] text-[var(--on-accent)]',
  secondary: 'bg-[color-mix(in_srgb,var(--blue)_15%,transparent)] text-[var(--blue-text)]',
  destructive: 'bg-[color-mix(in_srgb,var(--red)_12%,transparent)] text-[var(--red-text)]',
  success: 'bg-[color-mix(in_srgb,var(--green)_18%,transparent)] text-[var(--green-text)]',
}
export const buttonClass = (variant: Variant = 'primary', small = false) =>
  `press lift inline-flex items-center justify-center gap-2 font-semibold disabled:opacity-40 ${small ? 'h-8 min-w-11 rounded-full px-3 text-subhead relative after:absolute after:-inset-1.5' : 'h-[50px] rounded-btn px-5 text-body'} ${VARIANT[variant]}`

export function Button({ variant = 'primary', small, className = '', type = 'button', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; small?: boolean }) {
  return <button type={type} className={`${buttonClass(variant, small)} ${className}`} {...p} />
}

/** Button that morphs into a green confirmation with a drawn check. */
export function RequestButton({ requested, onClick, disabled, label = 'Request pickup' }: { requested: boolean; onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <Button variant={requested ? 'success' : 'primary'} className="w-full" onClick={onClick} disabled={disabled || requested} style={requested ? { opacity: 1 } : undefined} aria-live="polite">
      {requested && (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
          <m.path d="M4 12l5 5L20 6" {...drawCheck} transition={{ duration: 0.3 }} />
        </svg>
      )}
      {requested ? 'Requested' : label}
    </Button>
  )
}

export function TextField({ label, error, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const id = useId()
  return (
    <div className={error ? 'shake' : ''}>
      <label htmlFor={id} className="mb-1 block text-footnote text-label-2">{label}</label>
      <input id={id} className="field" aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...p} />
      {error && <p id={`${id}-e`} className="mt-1 text-footnote text-[var(--red-text)]">{error}</p>}
    </div>
  )
}

export function Select({ label, children, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-footnote text-label-2">{label}</label>
      <select id={id} className="field" {...p}>{children}</select>
    </div>
  )
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className="relative h-11 w-[51px] shrink-0 disabled:opacity-40">
      <span className={`absolute left-0 top-[6.5px] h-[31px] w-[51px] rounded-full transition-colors ${checked ? 'bg-green' : 'bg-fill'}`} />
      <m.span className="absolute left-[2px] top-[8.5px] h-[27px] w-[27px] rounded-full bg-white shadow-knob" initial={false} animate={{ x: checked ? 20 : 0 }} transition={springSnappy} />
    </button>
  )
}

export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  const id = useId()
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap rounded-[9px] bg-fill p-0.5" onKeyDown={(e) => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
      if (!step) return
      e.preventDefault()
      const i = (options.findIndex((o) => o.value === value) + step + options.length) % options.length
      onChange(options[i].value)
      e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[i]?.focus()
    }}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1} onClick={() => onChange(o.value)}
          className="relative h-8 flex-1 px-3 text-footnote font-semibold after:absolute after:-inset-y-1.5 after:inset-x-0">
          {o.value === value && <m.span layoutId={id} className="absolute inset-0 rounded-[7px] bg-surface shadow-card dark-thumb" transition={springSnappy} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Chip({ selected, children, onClick }: { selected?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button type="button" aria-pressed={!!selected} onClick={onClick}
      className={`press relative h-8 shrink-0 whitespace-nowrap rounded-full px-3 text-subhead capitalize after:absolute after:-inset-y-1.5 after:inset-x-0 ${selected ? 'bg-[var(--blue-solid)] text-[var(--on-accent)]' : 'bg-fill text-label'}`}>
      {children}
    </button>
  )
}

export const Tag = ({ children }: { children: ReactNode }) => <span className="rounded-full bg-fill px-3 py-1 text-footnote capitalize">{children}</span>

const ACCENTS = [211, 135, 3, 35, 280, 349]
export function avatarGradient(name: string) {
  const h = ACCENTS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % ACCENTS.length]
  return `linear-gradient(135deg, hsl(${h} 75% 42%), hsl(${h} 75% 30%))`
}
export function Avatar({ name, src, size = 40 }: { name: string; src?: string | null; size?: number }) {
  if (src) return <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  return <span aria-hidden className="grid shrink-0 place-items-center rounded-full font-semibold text-white" style={{ width: size, height: size, background: avatarGradient(name), fontSize: size * 0.38 }}>{initials(name)}</span>
}

export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section>
      {title && <h2 className="mb-2 px-4 text-footnote uppercase text-label-2">{title}</h2>}
      <div className="card rows overflow-hidden">{children}</div>
    </section>
  )
}

export function Row({ leading, title, subtitle, trailing, onClick, chevron }: { leading?: ReactNode; title: ReactNode; subtitle?: ReactNode; trailing?: ReactNode; onClick?: () => void; chevron?: boolean }) {
  const main = (
    <>
      {leading}
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-body [overflow-wrap:anywhere]">{title}</span>
        {subtitle && <span className="block text-subhead text-label-2 [overflow-wrap:anywhere]">{subtitle}</span>}
      </span>
      {chevron && <ChevronRight size={20} strokeWidth={1.75} className="text-label-3" aria-hidden />}
    </>
  )
  const cls = `flex flex-1 min-w-0 items-center gap-3 px-4 py-2 ${leading ? 'min-h-14' : 'min-h-11'}`
  return (
    <div className="flex items-center">
      {onClick ? <button type="button" className={`${cls} press`} onClick={onClick}>{main}</button> : <div className={cls}>{main}</div>}
      {trailing && <div className="flex shrink-0 items-center gap-2 pr-4">{trailing}</div>}
    </div>
  )
}

export const Skeleton = ({ className = 'h-14' }: { className?: string }) => <div className={`skeleton ${className}`} aria-hidden />
export const Loading = ({ rows = 3 }: { rows?: number }) => (
  <div role="status" aria-label="Loading" className="space-y-3">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} />)}</div>
)

export function Empty({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <Icon size={64} strokeWidth={1.25} className="text-label-3" aria-hidden />
      <h2 className="text-title3">{title}</h2>
      <p className="max-w-xs text-subhead text-label-2">{text}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** Entrance stagger: 40 ms apart, capped at 8 items. */
export function Item({ i, children }: { i: number; children: ReactNode }) {
  const reduce = useReducedMotion()
  return <m.div data-appear initial={{ opacity: 0, y: reduce ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: Math.min(i, 7) * 0.04 }}>{children}</m.div>
}

export function Roll({ value }: { value: number }) {
  const reduce = useReducedMotion()
  return (
    <span className="tnum relative inline-flex overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span data-appear key={value} initial={{ y: reduce ? 0 : '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reduce ? 0 : '-100%', opacity: 0 }} transition={{ duration: 0.25 }}>{value}</m.span>
      </AnimatePresence>
    </span>
  )
}

/** Large title that collapses into a 44px glass bar. With `gate` (log in, sign up, tracking): the
 * site's own brand bar and the form on one centred card. */
export function Page({ title, action, gate, children }: { title: string; action?: ReactNode; gate?: boolean; children: ReactNode }) {
  const [small, setSmall] = useState(false)
  useEffect(() => {
    const on = () => setSmall(window.scrollY > 12)
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  useEffect(() => { document.title = `${title} · Kadaisi Parcel` }, [title])
  if (gate) return (
    <div className="min-h-screen pb-8">
      <header className="border-b-[.5px] border-separator bg-surface pt-[env(safe-area-inset-top)]">
        <div className="gutter flex h-[60px] items-center justify-between gap-2">
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-headline max-[359px]:text-subhead"><img src="/icons/icon-192.png" alt="" width={28} height={28} className="rounded-lg" />Kadaisi Parcel</Link>
          <nav aria-label="Site" className="flex">
            {[['/pricing', 'Pricing'], ['/support', 'Support']].map(([to, label]) => <Link key={to} to={to} className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-subhead text-label-2">{label}</Link>)}
          </nav>
        </div>
      </header>
      <main className="gutter mx-auto max-w-[440px] pt-8 lg:pt-16">
        <div className="card space-y-6 p-6">
          <h1 className="text-title1">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  )
  return (
    <div className="pb-[calc(81px+env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)] lg:top-[60px]">
        <div className={`glass absolute inset-0 border-b-[.5px] border-separator transition-opacity duration-200 ${small ? 'opacity-100' : 'opacity-0'}`} />
        <div className="gutter relative mx-auto flex h-11 max-w-[680px] items-center justify-between">
          <span aria-hidden className={`text-headline transition-opacity duration-200 ${small ? 'opacity-100' : 'opacity-0'}`}>{title}</span>
          {action}
        </div>
      </header>
      <main className="gutter mx-auto max-w-[680px] space-y-6">
        <h1 className="text-large">{title}</h1>
        {children}
      </main>
    </div>
  )
}

/** Copies a value (a tracking number) and says so, in the button and in a toast. */
export function CopyButton({ value, what }: { value: string; what: string }) {
  const [done, setDone] = useState(false)
  const toast = useToast()
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(false), 2000); return () => clearTimeout(t) }, [done])
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); toast(`${what} copied`) } catch { toast(`Could not copy. ${what}: ${value}`) }
  }
  return (
    <button type="button" onClick={copy} className="press -my-3 inline-grid h-11 w-11 shrink-0 place-items-center rounded-full text-label-2 hover:bg-fill" aria-label={done ? `${what} copied` : `Copy ${what.toLowerCase()}`}>
      {done ? <Check size={16} strokeWidth={2} aria-hidden /> : <Copy size={16} strokeWidth={1.75} aria-hidden />}
    </button>
  )
}

/** For a tap that cannot be undone: it asks first, in place, and only the second tap acts. */
export function ConfirmButton({ label, question, yes, onConfirm, disabled }: { label: string; question: string; yes: string; onConfirm: () => void; disabled?: boolean }) {
  const [asking, setAsking] = useState(false)
  const [kept, setKept] = useState(false) // after "Keep it" the keyboard is back where it was
  const said = useId()
  const keep = () => { setKept(true); setAsking(false) }
  if (!asking) return <Button variant="destructive" className="w-full" autoFocus={kept} disabled={disabled} onClick={() => setAsking(true)}>{label}</Button>
  return (
    <div className="card space-y-2 p-4" role="group" aria-label={label} onKeyDown={(e) => { if (e.key === 'Escape') keep() }}>
      <p className="text-subhead" id={said}>{question}</p>
      <div className="flex gap-2">
        <Button variant="destructive" className="flex-1" disabled={disabled} onClick={() => { setAsking(false); onConfirm() }}>{yes}</Button>
        <Button variant="secondary" className="flex-1" autoFocus aria-describedby={said} onClick={keep}>Keep it</Button>
      </div>
    </div>
  )
}
