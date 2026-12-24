import { MODEL_NOTE } from '../content/topics.js'
import Playground from '../components/home/Playground.jsx'
import { AlgorithmCards } from '../components/home/sections.jsx'
import { PageHeader, Reveal } from '../components/ui.jsx'

export default function Algorithms() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Algorithms">Four ways to decide which process gets a core next. None is best for every workload.</PageHeader>
      <AlgorithmCards />
      <Reveal className="mt-12">
        <h2 className="mb-4 text-2xl font-bold">Race them yourself</h2>
        <Playground />
      </Reveal>
      <p className="mt-8 text-sm text-slate-500">{MODEL_NOTE}</p>
    </div>
  )
}
