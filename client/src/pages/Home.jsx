import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import { CountUp, Reveal } from '../components/ui.jsx'
import Playground from '../components/home/Playground.jsx'
import { AlgorithmCards, Challenge, Faq, Heading, Lifecycle, Marquee } from '../components/home/sections.jsx'
import { TOPICS } from '../content/topics.js'
import { hasWebGL } from '../scene/webgl.js'

const HeroChip = lazy(() => import('../scene/HeroChip.jsx'))

const TOPIC_COUNT = TOPICS.length
const WORDS = ['share the work', 'take turns', 'stay busy', 'beat the queue']

const FEATURES = [
  ['📘', 'Learn the ideas', 'Short chapters on cores, processes, queues and context switches.', '/learn'],
  ['🎮', 'Run a simulation', 'Step through time and read why each decision was made.', '/simulator'],
  ['🧩', 'Build a workload', 'Add your own processes or import them from a file.', '/processes'],
  ['⚖️', 'Compare results', 'The same workload through every algorithm, side by side.', '/compare'],
  ['📊', 'Read the analytics', 'Waiting time, utilization and load balance as charts.', '/analytics'],
  ['💾', 'Keep your runs', 'Save a simulation, then open or replay it later.', '/history'],
]

const STEPS = [
  ['Describe the work', 'Give each process an arrival time, a burst time and a priority.'],
  ['Choose a scheduler', 'Pick the algorithm and how many cores it may use.'],
  ['Watch it run', 'Move through the timeline and follow processes from queue to core.'],
  ['Measure it', 'Compare waiting, turnaround, response, utilization and load balance.'],
]

function RotatingWords({ still }) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (still) return undefined
    const timer = setInterval(() => setIndex((i) => (i + 1) % WORDS.length), 2600)
    return () => clearInterval(timer)
  }, [still])
  return (
    <span className="block h-[1.25em] overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.span key={index} className="gradient-text inline-block" initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-100%', opacity: 0 }}>
          {WORDS[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

export default function Home() {
  const reducedMotion = useReducedMotion()
  const [webgl] = useState(hasWebGL)
  const hero = useRef(null)
  const visible = useInView(hero, { initial: true })
  const lite = window.matchMedia('(max-width: 768px)').matches

  return (
    <>
      <section className="mx-auto grid min-h-screen max-w-7xl items-center gap-8 px-4 pt-36 pb-10 xl:pt-28 lg:grid-cols-2">
        <Reveal className="hero-dim">
          <p className="inline-block animate-float rounded-full border border-electric/30 bg-surface/70 px-4 py-1 text-sm font-semibold text-electric">✨ Multi-core scheduling, made visual</p>
          <h1 className="mt-5 text-5xl font-bold md:text-6xl xl:text-7xl">
            See how cores <RotatingWords still={reducedMotion} />
          </h1>
          <p className="mt-6 max-w-xl text-lg text-slate-400">
            CoreVerse 3D teaches multi-core process scheduling: read the idea, run it, then compare what each algorithm costs.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/simulator" className="btn btn-primary px-6 py-3 text-base">🚀 Open Simulator</Link>
            <a href="#playground" className="btn px-6 py-3 text-base">Play right here ↓</a>
          </div>
          <div className="mt-10 grid max-w-md grid-cols-3 gap-3 text-center">
            {[[4, 'algorithms'], [16, 'cores at most'], [TOPIC_COUNT, 'chapters']].map(([value, label]) => (
              <div key={label} className="glass lift p-3">
                <p className="gradient-text font-mono text-3xl font-bold"><CountUp value={value} /></p>
                <p className="text-xs text-slate-400">{label}</p>
              </div>
            ))}
          </div>
        </Reveal>
        <div ref={hero} className="h-80 md:h-[34rem]" aria-label="A processor with four glowing cores" role="img">
          {webgl ? (
            <Suspense fallback={null}>
              <HeroChip reducedMotion={reducedMotion} lite={lite} visible={visible} />
            </Suspense>
          ) : (
            <div className="mx-auto grid h-full max-w-xs grid-cols-2 content-center gap-4">
              {[1, 2, 3, 4].map((n) => <div key={n} className="glass grid aspect-square animate-float place-items-center font-mono text-electric" style={{ animationDelay: `${n * -1.3}s` }}>Core {n}</div>)}
            </div>
          )}
        </div>
      </section>

      <Marquee />

      <section id="playground" className="mx-auto max-w-7xl scroll-mt-4 px-4 py-20">
        <Heading eyebrow="Try it now" title="Be the scheduler">Pick an algorithm, change the number of cores, shuffle the jobs and watch what happens.</Heading>
        <Playground />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20">
        <Heading eyebrow="The contenders" title="Four ways to choose who runs next" />
        <AlgorithmCards />
      </section>

      <section className="mx-auto max-w-5xl px-4 py-20">
        <div className="grid items-start gap-10 lg:grid-cols-2">
          <div>
            <Heading eyebrow="Life of a process" title="Click through the states" />
            <Lifecycle />
          </div>
          <div>
            <Heading eyebrow="Challenge" title="Test yourself" />
            <Challenge />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20">
        <Heading eyebrow="Explore" title="Everything you can do" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([icon, title, text, to], i) => (
            <Reveal key={to} delay={(i % 3) * 0.08}>
              <Link to={to} className="glass lift group block h-full p-6">
                <span className="inline-block text-4xl transition duration-300 group-hover:scale-125 group-hover:-rotate-12" aria-hidden="true">{icon}</span>
                <h3 className="mt-3 text-xl font-bold">{title}</h3>
                <p className="mt-2 text-slate-400">{text}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-20">
        <Heading eyebrow="Four steps" title="How it works" />
        <ol className="relative space-y-8 pl-16">
          <motion.span className="absolute top-2 bottom-2 left-5 w-1 origin-top rounded bg-linear-to-b from-coral via-lavender to-crystal" initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 1.4 }} aria-hidden="true" />
          {STEPS.map(([title, text], i) => (
            <li key={title} className="relative">
              <span className="absolute top-5 -left-16 grid h-11 w-11 place-items-center rounded-full bg-linear-to-br from-coral to-lavender font-mono font-bold text-bg shadow-lg">{i + 1}</span>
              <Reveal className="glass lift p-6" delay={i * 0.1}>
                <h3 className="text-2xl font-bold">{title}</h3>
                <p className="mt-2 text-slate-400">{text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-20">
        <Heading eyebrow="Questions" title="Good to know" />
        <Faq />
      </section>

      <section className="px-4 pb-20">
        <Reveal className="mx-auto max-w-5xl rounded-3xl bg-linear-to-r from-coral via-rose to-lavender p-10 text-center text-bg shadow-2xl shadow-coral/20">
          <h2 className="text-3xl font-bold text-bg md:text-4xl">Ready to run your first schedule?</h2>
          <p className="mt-3 text-bg/80">Four sample processes are already loaded.</p>
          <Link to="/simulator" className="mt-6 inline-block rounded-full bg-bg px-8 py-3 font-bold text-ink transition hover:-translate-y-1 hover:scale-105 hover:shadow-xl">Open Simulator →</Link>
        </Reveal>
      </section>
    </>
  )
}
