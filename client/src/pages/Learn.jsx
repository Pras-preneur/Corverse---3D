import { useState } from 'react'
import { motion } from 'framer-motion'
import { MODEL_NOTE, TOPICS } from '../content/topics.js'
import { LESSONS } from '../content/lessons.js'
import LessonDemo from '../components/learn/LessonDemo.jsx'
import Quiz from '../components/learn/Quiz.jsx'
import { PageHeader, Reveal } from '../components/ui.jsx'

const TOTAL = TOPICS.reduce((sum, t) => sum + LESSONS[t.id].quiz.length, 0)

export default function Learn() {
  const [answers, setAnswers] = useState({})
  const [search, setSearch] = useState('')
  const correct = Object.values(answers).filter(Boolean).length
  const passed = (id) => LESSONS[id].quiz.every((_, i) => answers[`${id}-${i}`])
  const shown = TOPICS.filter((t) => `${t.title} ${t.text}`.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Learn" actions={<p className="font-mono text-sm text-done" aria-live="polite">Quiz score: {correct} / {TOTAL}</p>}>
        The ideas behind multi-core scheduling, one short chapter at a time.
      </PageHeader>
      <div className="glass sticky top-16 z-10 mb-6 p-3 md:top-3">
        <div className="h-2.5 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-label="Quiz progress" aria-valuenow={correct} aria-valuemax={TOTAL}>
          <motion.div className="h-full bg-linear-to-r from-coral via-lavender to-crystal" animate={{ width: `${(correct / TOTAL) * 100}%` }} />
        </div>
        {correct === TOTAL && <p className="mt-2 animate-pop text-center font-bold text-done">🎓 Course complete!</p>}
      </div>
      <input className="field mb-3" type="search" placeholder="🔍 Search chapters…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search chapters" />
      <nav className="mb-8 flex flex-wrap gap-2" aria-label="Chapters">
        {shown.map((t) => <a key={t.id} href={`#${t.id}`} className={`btn ${passed(t.id) ? 'border-done text-done' : ''}`}>{passed(t.id) && '✓ '}{t.title}</a>)}
      </nav>
      {shown.length === 0 && <p className="text-slate-400">No chapter matches that search.</p>}
      <div className="space-y-4">
        {TOPICS.map((t, i) => (
          <Reveal key={t.id} className={shown.includes(t) ? '' : 'hidden'}>
            <section id={t.id} className="glass scroll-mt-20 p-6">
              <p className="font-mono text-sm text-violet">Chapter {i + 1} {passed(t.id) && <span className="text-done">· ✓ quiz passed</span>}</p>
              <h2 className="mt-1 text-2xl font-bold">{t.title}</h2>
              <p className="mt-3">{t.text}</p>
              <p className="mt-2 text-slate-300">{LESSONS[t.id].more}</p>
              <p className="mt-3 border-l-2 border-cyan pl-3 text-slate-400">Example: {t.example}</p>
              <LessonDemo lesson={LESSONS[t.id]} />
              <Quiz questions={LESSONS[t.id].quiz} onAnswer={(q, ok) => setAnswers((a) => ({ ...a, [`${t.id}-${q}`]: ok }))} />
            </section>
          </Reveal>
        ))}
      </div>
      <p className="mt-8 rounded-lg border border-ready/40 p-4 text-sm text-ready">{MODEL_NOTE}</p>
    </div>
  )
}
