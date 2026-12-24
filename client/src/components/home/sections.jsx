import { useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import { ALGORITHM_INFO } from '../../content/algorithms.js'
import { TOPICS, MODEL_NOTE } from '../../content/topics.js'
import { LESSONS } from '../../content/lessons.js'
import Quiz from '../learn/Quiz.jsx'
import { Reveal } from '../ui.jsx'

export const Heading = ({ eyebrow, title, children }) => (
  <Reveal className="mx-auto mb-10 max-w-2xl text-center">
    <p className="font-mono text-sm font-semibold tracking-widest text-pink uppercase">{eyebrow}</p>
    <h2 className="mt-2 text-3xl font-bold md:text-5xl">{title}</h2>
    {children && <p className="mt-3 text-slate-400">{children}</p>}
  </Reveal>
)

export function Marquee() {
  return (
    <div className="overflow-hidden border-y border-ink/10 bg-surface/60 py-3">
      <div className="flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
        {[0, 1].flatMap((copy) =>
          TOPICS.map((t) => (
            <Link key={`${copy}-${t.id}`} to="/learn" tabIndex={copy ? -1 : 0} aria-hidden={copy === 1} className="rounded-full border border-ink/10 px-4 py-1 text-sm font-semibold whitespace-nowrap text-slate-400 transition hover:border-electric hover:text-electric">
              {t.title}
            </Link>
          )),
        )}
      </div>
    </div>
  )
}

// A card that tilts towards the mouse.
function Tilt({ children, className }) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotateX = useSpring(x, { stiffness: 200, damping: 20 })
  const rotateY = useSpring(y, { stiffness: 200, damping: 20 })
  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    y.set(((e.clientX - box.left) / box.width - 0.5) * 16)
    x.set(-((e.clientY - box.top) / box.height - 0.5) * 16)
  }
  const reset = () => {
    x.set(0)
    y.set(0)
  }
  return (
    <motion.div className={className} style={{ rotateX, rotateY, transformPerspective: 800 }} onPointerMove={move} onPointerLeave={reset}>
      {children}
    </motion.div>
  )
}

const LOOKS = { fcfs: ['🚶', 'from-crystal to-lavender'], sjf: ['⚡', 'from-done to-crystal'], rr: ['🔁', 'from-lavender to-rose'], priority: ['👑', 'from-ready to-coral'] }

export function AlgorithmCards() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {ALGORITHM_INFO.map((a, i) => (
        <Reveal key={a.id} delay={i * 0.08}>
          <Tilt className="h-full">
            <Link to={`/algorithms/${a.id}`} className="glass group block h-full overflow-hidden p-5">
              <span className={`grid h-14 w-14 place-items-center rounded-2xl bg-linear-to-br text-2xl shadow-lg transition duration-300 group-hover:scale-110 group-hover:rotate-6 ${LOOKS[a.id][1]}`} aria-hidden="true">{LOOKS[a.id][0]}</span>
              <h3 className="mt-4 text-xl font-bold">{a.name}</h3>
              <p className="mt-1 text-xs font-semibold text-violet">{a.preemption}</p>
              <p className="mt-2 text-sm text-slate-400">{a.idea}</p>
              <p className="mt-3 text-sm text-done">✓ {a.strengths[0]}</p>
              <p className="text-sm text-ready">✗ {a.weaknesses[0]}</p>
              <p className="mt-3 text-sm font-semibold text-electric">See it run <span className="inline-block transition group-hover:translate-x-2">→</span></p>
            </Link>
          </Tilt>
        </Reveal>
      ))}
    </div>
  )
}

const STATES = [
  ['New', '🌱', 'The process has been created but has not arrived in the system yet.'],
  ['Ready', '⏳', 'It could run right now, but it is waiting in the queue for a free core.'],
  ['Running', '⚙️', 'A core is executing it. A preemptive scheduler can send it back to Ready.'],
  ['Completed', '🏁', 'All of its burst time has been done and the core is free again.'],
]

export function Lifecycle() {
  const [chosen, setChosen] = useState(0)
  return (
    <Reveal className="glass p-6">
      <div className="relative grid grid-cols-4 gap-2">
        <div className="absolute top-7 right-[12.5%] left-[12.5%] h-1 rounded bg-ink/10">
          <motion.div className="h-full rounded bg-linear-to-r from-coral to-lavender" animate={{ width: `${(chosen / 3) * 100}%` }} />
        </div>
        {STATES.map(([name, icon], i) => (
          <button key={name} onClick={() => setChosen(i)} aria-pressed={i === chosen} className="group relative flex cursor-pointer flex-col items-center gap-2">
            <span className={`grid h-14 w-14 place-items-center rounded-full border-2 bg-surface text-2xl transition group-hover:scale-110 ${i <= chosen ? 'border-electric' : 'border-ink/10'} ${i === chosen ? 'shadow-lg shadow-electric/40' : ''}`} aria-hidden="true">{icon}</span>
            <span className="text-xs font-semibold sm:text-sm">{name}</span>
          </button>
        ))}
      </div>
      <motion.p key={chosen} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 min-h-12 text-center text-slate-400" aria-live="polite">
        {STATES[chosen][2]}
      </motion.p>
      <div className="text-center">
        <button className="btn" onClick={() => setChosen((chosen + 1) % STATES.length)}>{chosen === 3 ? 'Start again ↺' : 'Next state →'}</button>
      </div>
    </Reveal>
  )
}

const CHALLENGE = ['multicore', 'process', 'cpu'].map((id) => LESSONS[id].quiz[0])

export function Challenge() {
  const [right, setRight] = useState({})
  const score = Object.values(right).filter(Boolean).length
  return (
    <Reveal className="glass p-6">
      <p className="flex items-center justify-between font-semibold">
        <span>Three quick questions</span>
        <motion.span key={score} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="font-mono text-electric">{score} / {CHALLENGE.length}</motion.span>
      </p>
      <Quiz questions={CHALLENGE} onAnswer={(index, correct) => setRight((r) => ({ ...r, [index]: correct }))} />
      {score === CHALLENGE.length && <p className="mt-4 animate-pop text-center text-lg font-bold">🎉 All correct! <Link to="/learn" className="text-electric underline">Take the full course</Link></p>}
    </Reveal>
  )
}

const FAQ = [
  ['Do I need to know operating systems already?', 'No. Start with Learn: each chapter has a short explanation, an animation and a quiz.'],
  ['Are the numbers on this page real?', 'Yes. The playground, the showdown bars and the Simulator all use the same scheduling engine.'],
  ['Can I use my own processes?', 'Yes. Add them on the Processes page, or import a JSON or CSV file.'],
  ['Is this how a real operating system schedules?', MODEL_NOTE],
  ['Will my runs be saved?', 'Yes, to a database if one is connected, and otherwise in this browser.'],
]

export function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <div className="space-y-3">
      {FAQ.map(([question, answer], i) => (
        <Reveal key={question} delay={i * 0.05} className="glass overflow-hidden">
          <button className="flex w-full cursor-pointer items-center justify-between gap-4 p-4 text-left font-semibold" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
            {question}
            <motion.span animate={{ rotate: open === i ? 45 : 0 }} className="text-2xl text-electric" aria-hidden="true">+</motion.span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                <p className="px-4 pb-4 text-slate-400">{answer}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </Reveal>
      ))}
    </div>
  )
}
