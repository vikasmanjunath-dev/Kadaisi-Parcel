import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, m, useDragControls, useIsPresent, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { DETENTS, snapDetent } from '../lib/domain'

const spring = { type: 'spring', stiffness: 300, damping: 30, mass: 1 } as const

function useDesktop() {
  const [d, set] = useState(() => matchMedia('(min-width: 900px)').matches)
  useEffect(() => { const m = matchMedia('(min-width: 900px)'); const on = () => set(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on) }, [])
  return d
}

export function Sheet({ open, onClose, label, children, initial = 1 }: { open: boolean; onClose: () => void; label: string; children: ReactNode; initial?: number }) {
  return <AnimatePresence>{open && <Panel onClose={onClose} label={label} initial={initial}>{children}</Panel>}</AnimatePresence>
}

function Panel({ onClose, label, children, initial }: { onClose: () => void; label: string; children: ReactNode; initial: number }) {
  const desktop = useDesktop()
  const reduce = useReducedMotion()
  const drag = useDragControls()
  const ref = useRef<HTMLDivElement>(null)
  const [detent, setDetent] = useState(DETENTS[initial])
  const close = useRef(onClose)
  close.current = onClose
  const full = DETENTS[2]
  const present = useIsPresent() // false while the exit animation runs

  useEffect(() => {
    if (!present) return
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current()
      if (e.key === 'Tab') {
        const f = ref.current!.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,select,textarea,[tabindex="0"]')
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    addEventListener('keydown', key)
    return () => { removeEventListener('keydown', key); prev?.focus?.() }
  }, [present])

  const modal = !desktop && detent >= 0.6
  useEffect(() => {
    if (!modal || !present) return
    const was = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = was }
  }, [modal, present])

  // The panel is always 92vh tall and translated down to the current detent.
  const y = `${(full - detent) * 100}vh`
  const hidden = desktop || reduce ? { opacity: 0, y: desktop ? 0 : y } : { y: '92vh' }
  return (
    <>
      <m.div className="fixed inset-0 z-[1000] bg-black/25" style={{ pointerEvents: desktop || detent < 0.6 ? 'none' : 'auto' }}
        initial={{ opacity: 0 }} animate={{ opacity: !desktop && detent >= 0.6 ? 1 : 0 }} exit={{ opacity: 0 }} onClick={onClose} />
      <m.div ref={ref} role="dialog" aria-modal={!desktop && detent >= 0.6 ? true : undefined} aria-label={label} tabIndex={-1} data-detent={detent}
        className={desktop
          ? 'card fixed bottom-24 left-5 top-5 lg:bottom-5 lg:top-20 z-[1001] flex w-[380px] flex-col overflow-hidden shadow-float outline-none'
          : 'fixed inset-x-0 bottom-0 z-[1001] flex h-[92vh] flex-col rounded-t-sheet bg-surface shadow-sheet outline-none'}
        data-appear initial={hidden} animate={desktop ? { opacity: 1, y: 0 } : { opacity: 1, y }} exit={hidden} transition={reduce ? { duration: 0.15 } : spring}
        drag={desktop || reduce ? false : 'y'} dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.1, bottom: 0.9 }}
        onDragEnd={(_, info) => {
          const next = snapDetent(detent - info.offset.y / innerHeight, -info.velocity.y / innerHeight)
          if (next == null) onClose(); else setDetent(next)
        }}>
        <div className="relative h-11 shrink-0 touch-none" onPointerDown={(e) => drag.start(e)}>
          {!desktop && (
            <button type="button" aria-label="Resize sheet" onClick={() => setDetent(DETENTS[(DETENTS.indexOf(detent) + 1) % DETENTS.length])}
              className="absolute left-1/2 top-0 flex h-11 w-16 -translate-x-1/2 justify-center pt-2">
              <span className="h-[5px] w-9 rounded-[3px] bg-label-3" />
            </button>
          )}
          <button type="button" aria-label="Close" onClick={onClose} onPointerDown={(e) => e.stopPropagation()} className="press absolute right-2 top-0 grid h-11 w-11 place-items-center text-label-2">
            <X size={22} strokeWidth={1.75} />
          </button>
        </div>
        <div className="gutter overflow-y-auto overscroll-contain pb-[calc(24px+env(safe-area-inset-bottom))]" style={desktop ? undefined : { maxHeight: `calc(${detent * 100}vh - 44px)` }}>{children}</div>
      </m.div>
    </>
  )
}
