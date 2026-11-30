import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const Ctx = createContext<(msg: string) => void>(() => {})
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null)
  const timer = useRef<number>()
  const show = useCallback((msg: string) => {
    clearTimeout(timer.current)
    setToast({ id: Date.now(), msg })
    timer.current = window.setTimeout(() => setToast(null), 3000)
  }, [])
  return (
    <Ctx.Provider value={show}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] z-[2000] flex justify-center px-4">
        <AnimatePresence>
          {toast && (
            <motion.div key={toast.id} drag="y" dragConstraints={{ top: 0, bottom: 0 }} onDragEnd={(_, i) => i.offset.y < -20 && setToast(null)}
              initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }}
              className="glass pointer-events-auto rounded-full px-4 py-3 text-subhead font-semibold text-label shadow-float">
              {toast.msg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}
