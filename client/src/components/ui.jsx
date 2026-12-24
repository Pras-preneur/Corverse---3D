import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { animate, motion, useInView, useReducedMotion } from 'framer-motion'

export const PROCESS_COLORS = ['#a9ddf2', '#ff8f91', '#b8a5e8', '#7ed9a0', '#f2c078', '#e8b6ca', '#79aee0', '#d3e58f']

export const processColor = (pid, processes) =>
  PROCESS_COLORS[Math.max(0, processes.findIndex((p) => p.pid === pid)) % PROCESS_COLORS.length]

export function Panel({ title, className = '', children }) {
  return (
    <motion.section
      className={`glass p-5 transition-[box-shadow,border-color] duration-300 hover:border-electric/40 hover:shadow-xl hover:shadow-electric/15 ${className}`}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
    >
      {title && <h2 className="mb-3 text-lg font-bold">{title}</h2>}
      {children}
    </motion.section>
  )
}

export function PageHeader({ title, children, actions }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ type: 'spring', stiffness: 120 }}>
        <h1 className="gradient-text inline-block text-3xl font-bold md:text-5xl">{title}</h1>
        <motion.span className="mt-2 block h-1.5 w-24 origin-left rounded-full bg-linear-to-r from-coral via-lavender to-crystal" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.2, duration: 0.6 }} />
        <p className="mt-3 max-w-2xl text-slate-400">{children}</p>
      </motion.div>
      {actions}
    </header>
  )
}

export function Reveal({ children, className, delay = 0 }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay }}
    >
      {children}
    </motion.div>
  )
}

export function CountUp({ value, decimals = 0, suffix = '' }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(0)

  useEffect(() => {
    if (!inView) return undefined
    if (reduced) {
      setShown(value)
      return undefined
    }
    const controls = animate(0, value, { duration: 0.8, onUpdate: setShown })
    return () => controls.stop()
  }, [inView, value, reduced])

  return <span ref={ref}>{shown.toFixed(decimals)}{suffix}</span>
}

export function Stat({ label, value, decimals, suffix }) {
  return (
    <div className="glass lift relative overflow-hidden p-4">
      <span className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-coral via-lavender to-crystal" />
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-1 font-mono text-2xl text-cyan">
        <CountUp value={value} decimals={decimals} suffix={suffix} />
      </p>
    </div>
  )
}

export function ErrorNotice({ errors }) {
  return (
    <Panel title="The workload needs fixing">
      <ul className="list-inside list-disc text-ready">
        {errors.map((e) => <li key={e}>{e}</li>)}
      </ul>
      <Link to="/processes" className="btn mt-4">Edit processes</Link>
    </Panel>
  )
}
