import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, m } from 'framer-motion'

const Ctx = createContext<(msg: string) => void>(() => {})
/** About 3 seconds, longer for long sentences, never more than 8. */
export const toastMs = (msg: string) => Math.min(8000, Math.max(3000, msg.length * 70))
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null)
  const timer = useRef<number>()
  const count = useRef(0)
  const show = useCallback((msg: string) => {
    clearTimeout(timer.current)
    setToast({ id: ++count.current, msg })
    timer.current = window.setTimeout(() => setToast(null), toastMs(msg))
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <Ctx.Provider value={show}>
      {children}
      <div aria-live="polite" aria-atomic="true" role="status" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] z-[2000] flex justify-center px-4">
        <AnimatePresence>
          {toast && (
            <m.div key={toast.id} drag="y" dragConstraints={{ top: 0, bottom: 0 }} onDragEnd={(_, i) => i.offset.y < -20 && setToast(null)}
              data-appear initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }}
              className="glass pointer-events-auto max-w-[min(100%,28rem)] rounded-[22px] px-4 py-3 text-center text-subhead font-semibold text-label shadow-float">
              {toast.msg}
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}
