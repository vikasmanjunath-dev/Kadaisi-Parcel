import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { eyebrowClass, panel } from './site-blocks'

/** Content approaching from a distance, tied to the scroll so it reverses when scrolling back. */
export function Walk({ children }: { children: ReactNode }) {
  return useReducedMotion() ? <div className="space-y-6">{children}</div> : <WalkIn>{children}</WalkIn>
}
function WalkIn({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.7'] })
  const opacity = useTransform(scrollYProgress, [0, 0.75], [0, 1])
  const y = useTransform(scrollYProgress, [0, 1], [120, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [0.86, 1])
  return <motion.div ref={ref} className="walk space-y-6" style={{ opacity, y, scale, transformOrigin: '50% 0' }}>{children}</motion.div>
}

/** How far through the current scene the visitor is (0..1). 1 when the scene is not pinned. */
const SceneProgress = createContext<MotionValue<number> | null>(null)
export function useSceneStep(steps: number, from = 0.15, to = 0.8) {
  const progress = useContext(SceneProgress)
  const fallback = useMotionValue(1)
  const value = progress ?? fallback
  const stepOf = (v: number) => Math.max(0, Math.min(steps, Math.floor(((v - from) / (to - from)) * steps) + 1))
  const [step, setStep] = useState(() => stepOf(value.get()))
  useMotionValueEvent(value, 'change', (v) => setStep(stepOf(v)))
  useEffect(() => setStep(stepOf(value.get())), [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return step
}

type ChapterProps = { n: number; total: number; id: string; film: number; label: string; title: string; text: string; actions?: ReactNode; children: ReactNode }

const chip = (p: ChapterProps) => <p className={`${eyebrowClass} w-fit rounded-full bg-black/85 px-4 py-2`}>Scene {p.n} of {p.total} · {p.label}</p>

export function Chapter(props: ChapterProps) {
  const reduce = useReducedMotion()
  const [pinned, setPinned] = useState(!reduce)
  const [size, setSize] = useState(0)
  useEffect(() => {
    // Give pinning another chance when the window really changes. Small height changes are
    // ignored: phone browsers resize while the address bar hides and shows.
    let width = innerWidth, height = innerHeight
    const again = () => {
      if (innerWidth === width && Math.abs(innerHeight - height) < 140) return
      width = innerWidth; height = innerHeight
      setPinned(!reduce); setSize((s) => s + 1)
    }
    addEventListener('resize', again)
    return () => removeEventListener('resize', again)
  }, [reduce])
  return pinned && !reduce
    ? <Pinned key={size} {...props} onTooSmall={() => setPinned(false)} />
    : <Flow {...props} />
}

function Story({ title, text, actions, id, words }: ChapterProps & { words: ReactNode }) {
  return (
    <div className={`${panel} space-y-4`}>
      <h2 id={`${id}-h`} className="text-title1" aria-label={title}>{words}</h2>
      <p className="text-body text-label-2">{text}</p>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  )
}

/** Small screens and reduced motion: the same scene as ordinary content. */
function Flow(props: ChapterProps) {
  return (
    <section id={props.id} data-film={props.film} data-chapter={props.id} aria-labelledby={`${props.id}-h`} className="scroll-mt-16 pt-6">
      <Walk>
        {chip(props)}
        <div className="grid gap-4 lg:grid-cols-2 lg:items-center">
          <Story {...props} words={props.title} />
          <div>{props.children}</div>
        </div>
      </Walk>
    </section>
  )
}

function Word({ word, i, count, enter }: { word: string; i: number; count: number; enter: MotionValue<number> }) {
  const start = 0.35 + (i / count) * 0.45
  const opacity = useTransform(enter, [start, start + 0.18], [0.08, 1])
  const y = useTransform(enter, [start, start + 0.18], [36, 0])
  return <motion.span aria-hidden className="inline-block whitespace-pre" style={{ opacity, y }}>{word} </motion.span>
}

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a))

/**
 * The scene stays still while the film keeps moving behind it. Text walks in, the camera moves,
 * then the visitor walks past it. Wide screens show story and panel side by side; narrow ones
 * show the story first and the panel second.
 */
function Pinned(props: ChapterProps & { onTooSmall: () => void }) {
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const story = useRef<HTMLDivElement>(null)
  const side = useRef<HTMLDivElement>(null)
  const [wide] = useState(() => matchMedia('(min-width: 1024px)').matches)
  const { scrollYProgress: enter } = useScroll({ target: section, offset: ['start end', 'start start'] })
  const { scrollYProgress: p } = useScroll({ target: section, offset: ['start start', 'end end'] })

  const { onTooSmall } = props
  useLayoutEffect(() => {
    const room = stage.current!.clientHeight - 88 // chip and breathing space
    const tallest = Math.max(story.current!.offsetHeight, side.current!.offsetHeight)
    if (room < 420 || tallest > room) onTooSmall()
  }, [onTooSmall])

  const leave = (v: number) => span(v, 0.9, 1)
  const storyOpacity = useTransform([enter, p], ([e, v]: number[]) => span(e, 0.25, 0.75) * (1 - (wide ? leave(v) : span(v, 0.37, 0.47))))
  const storyScale = useTransform([enter, p], ([e, v]: number[]) => 0.8 + 0.2 * span(e, 0.25, 1) + 0.12 * (wide ? leave(v) : span(v, 0.37, 0.47)))
  const storyY = useTransform(enter, [0.25, 1], [120, 0])
  const sideIn = (v: number) => (wide ? span(v, 0.02, 0.22) : span(v, 0.48, 0.6))
  const sideOpacity = useTransform(p, (v) => sideIn(v) * (1 - leave(v)))
  const sideScale = useTransform(p, (v) => 0.8 + 0.2 * sideIn(v) + 0.12 * leave(v))
  const sideX = useTransform(p, (v) => (wide ? 140 * (1 - sideIn(v)) : 0))
  const storyEvents = useTransform(storyOpacity, (o) => (o > 0.5 ? 'auto' : 'none'))
  const sideEvents = useTransform(sideOpacity, (o) => (o > 0.5 ? 'auto' : 'none'))
  const words = props.title.split(' ')
  const cell = wide ? '' : 'col-start-1 row-start-1'

  return (
    <section ref={section} id={props.id} data-film={props.film} data-chapter={props.id} data-pinned aria-labelledby={`${props.id}-h`} className="relative h-[240svh]">
      <div ref={stage} className="sticky top-[60px] flex h-[calc(100svh-60px)] flex-col justify-center gap-4">
        <motion.div style={{ opacity: storyOpacity }} className={wide ? '' : '!opacity-100'}>{chip(props)}</motion.div>
        <div className={`grid items-center gap-5 ${wide ? 'grid-cols-[1.05fr_1fr]' : 'grid-cols-1'}`}>
          <motion.div ref={story} className={`walk ${cell}`} style={{ opacity: storyOpacity, scale: storyScale, y: storyY, pointerEvents: storyEvents }}>
            <Story {...props} words={words.map((w, i) => <Word key={i} word={w} i={i} count={words.length} enter={enter} />)} />
          </motion.div>
          <motion.div ref={side} className={`walk ${cell}`} style={{ opacity: sideOpacity, scale: sideScale, x: sideX, pointerEvents: sideEvents }}>
            <SceneProgress.Provider value={p}>{props.children}</SceneProgress.Provider>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

/** Progress dots for the story scenes. */
export function SceneDots({ scenes }: { scenes: { id: string; label: string }[] }) {
  const [active, setActive] = useState('')
  useEffect(() => {
    const on = () => {
      let current = ''
      for (const s of scenes) if ((document.getElementById(s.id)?.getBoundingClientRect().top ?? Infinity) < innerHeight / 2) current = s.id
      setActive(current)
    }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [scenes])
  return (
    <nav aria-label="Story scenes" className="fixed right-1 top-1/2 z-30 hidden -translate-y-1/2 flex-col rounded-full bg-black/70 xl:flex">
      {scenes.map((s, i) => (
        <button key={s.id} type="button" aria-label={`Scene ${i + 1}: ${s.label}`} aria-current={active === s.id ? 'step' : undefined}
          onClick={() => document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' })} className="grid h-11 w-8 place-items-center">
          <span className={`block rounded-full transition-all ${active === s.id ? 'h-6 w-2.5 bg-blue' : 'h-2.5 w-2.5 bg-white/60'}`} />
        </button>
      ))}
    </nav>
  )
}
