// Full-screen CPU that stays in view while the reader scrolls through its layers.
import { lazy, Suspense, useRef, useState } from 'react'
import { motion, useInView, useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion'
import { hasWebGL } from '../../scene/webgl.js'

const ChipStoryScene = lazy(() => import('../../scene/ChipStoryScene.jsx'))

const CHAPTERS = [
  { until: 0.07 },
  { until: 0.2, step: '01 · The computer', title: 'Open the case', text: 'Slide off the glass side panel. Inside are the motherboard, graphics card, memory, power supply and fans.' },
  { until: 0.35, step: '02 · The motherboard', title: 'The board that connects it all', text: 'Every part plugs into the motherboard. The processor sits near the top, under a large cooler, next to the memory sticks.' },
  { until: 0.47, step: '03 · The cooler', title: 'Take the heat away', text: 'A working processor gets hot. The copper pipes carry that heat up into thin fins, and the fan blows it away.' },
  { until: 0.6, step: '04 · The socket', title: 'Lift out the processor', text: 'The lever releases the metal load plate, and the processor comes out of its socket.' },
  { until: 0.69, step: '05 · The heat spreader', title: 'Lift the lid', text: 'The metal cap protects the chip and passes its heat to the cooler. Under it sits thermal paste, then the silicon.' },
  { until: 0.79, step: '06 · The die', title: 'Eight cores, one shared cache', text: 'This small slab of silicon does all the work. Each core can run one process at a time, and they share the cache in the middle.' },
  { until: 0.89, step: '07 · One core', title: 'Zoom into a single core', text: 'The scheduler hands a ready process to a free core. For that time slice, everything here works for that process.' },
  { until: 1.01, step: '08 · Inside the core', title: 'Fetch, decode, execute', text: 'Instructions are fetched from cache, decoded, queued and run by the ALUs and FPU. A context switch saves the registers and loads another process.' },
]

export default function ChipStory({ intro }) {
  const section = useRef(null)
  const still = useReducedMotion()
  const visible = useInView(section, { initial: true })
  const [webgl] = useState(hasWebGL)
  const [chapter, setChapter] = useState(0)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', (p) => setChapter(CHAPTERS.findIndex((c) => p < c.until)))
  const current = CHAPTERS[Math.max(0, chapter)]

  return (
    <section ref={section} className="relative h-[1000vh]" aria-label="A computer opening up to show one processor core">
      <div className="sticky top-0 h-screen overflow-hidden bg-[#07080b]">
        {webgl ? (
          <Suspense fallback={<p className="p-10 text-slate-400">Building the computer…</p>}>
            <ChipStoryScene progress={scrollYProgress} still={still} visible={visible} />
          </Suspense>
        ) : <p className="p-10 text-ready">This browser has no WebGL, so the 3D computer cannot be shown.</p>}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-[#07080b]/90 via-[#07080b]/35 via-35% to-transparent to-60%" />
        <div className="pointer-events-none absolute inset-0 flex items-end px-5 pb-16 md:items-center md:px-12 md:pb-0">
          <motion.div key={chapter} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="pointer-events-auto max-w-md">
            {current.step ? (
              <>
                <p className="font-mono text-sm tracking-widest text-electric uppercase">{current.step}</p>
                <h2 className="mt-3 text-4xl font-bold md:text-5xl">{current.title}</h2>
                <p className="mt-4 text-lg text-slate-300">{current.text}</p>
              </>
            ) : intro}
          </motion.div>
        </div>
        <p className="absolute bottom-4 left-1/2 -translate-x-1/2 animate-float font-mono text-xs text-slate-400">
          {chapter === CHAPTERS.length - 1 ? 'Keep scrolling ↓' : 'Scroll to open the computer ↓'}
        </p>
        <a href="#playground" className="btn absolute right-4 bottom-3 px-3 py-1 text-sm">Skip the tour</a>
      </div>
    </section>
  )
}
