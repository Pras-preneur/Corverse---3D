import { lazy, Suspense, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useStore } from '../store/useStore.js'
import { processColor } from '../components/ui.jsx'
import Board from './Board.jsx'
import CameraRig from './CameraRig.jsx'
import Cores from './Cores.jsx'
import ProcessCube from './ProcessCube.jsx'
import Studio from './chip/Studio.jsx'
import { castShadows } from './shadows.js'
import { boardLayout, completionOrder, groupByTime, placeProcesses } from './layout.js'

const Effects = lazy(() => import('./Effects.jsx'))

// Reads the playback clock each frame and tells the objects what to show.
// Nothing here sets React state.
function Director({ result, layout, frame, registry, reduced }) {
  const data = useMemo(() => ({ events: groupByTime(result.events), order: completionOrder(result.events) }), [result])
  const last = useRef({ result: null, time: -1 })

  useFrame(({ clock }) => {
    const { position, speed } = useStore.getState().playback
    const time = Math.min(Math.floor(position), result.snapshots.length - 1)
    const current = frame.current

    if (last.current.result !== result || last.current.time !== time) {
      // Effects play for single forward steps only, not for jumps or rewinds.
      const stepped = time === (last.current.result === result ? last.current.time + 1 : 0)
      last.current = { result, time }
      current.snapshot = result.snapshots[time]
      current.places = placeProcesses(layout, current.snapshot, result.processes, data.order)
      current.events = stepped ? (data.events.get(time) ?? []) : []
      current.origins = Object.fromEntries(Object.entries(registry.current).map(([pid, p]) => [pid, p.clone()]))
      current.startedAt = clock.elapsedTime
    }

    current.speed = speed
    current.reduced = reduced
    current.duration = Math.max(0.3, 0.9 / speed)
    current.age = clock.elapsedTime - current.startedAt
    current.fraction = time < result.snapshots.length - 1 ? position - Math.floor(position) : 0
  }, -1)

  return null
}

function Shadowed({ layout, children }) {
  const group = useRef()
  useLayoutEffect(() => castShadows(group.current), [layout])
  return <group ref={group}>{children}</group>
}

export default function ProcessorScene({ result, command, lowGraphics, reducedMotion, visible, onHover, onSelectCore }) {
  const frame = useRef({ events: [] })
  const registry = useRef({})
  const layout = useMemo(() => boardLayout(result.settings.cores, result.processes.length), [result])
  const colors = useMemo(() => Object.fromEntries(result.processes.map((p) => [p.pid, processColor(p.pid, result.processes)])), [result])
  const bursts = useMemo(() => Object.fromEntries(result.processes.map((p) => [p.pid, p.burst])), [result])

  return (
    <Canvas frameloop={visible ? 'always' : 'never'} camera={{ position: [0, 12, 14], fov: 40 }} dpr={lowGraphics ? 1 : [1, 1.75]} shadows={!lowGraphics} gl={{ antialias: !lowGraphics }}>
      <color attach="background" args={['#0c0e14']} />
      <Studio key={lowGraphics} intensity={0.55} shadows={lowGraphics ? 0 : Math.ceil(layout.bounds.width / 2) + 4} sun={[8, 22, 14]} />
      <Director result={result} layout={layout} frame={frame} registry={registry} reduced={reducedMotion} />
      <Shadowed layout={layout}>
        <Board layout={layout} />
        <Cores layout={layout} focus={command.type === 'core' ? command.id : null} frame={frame} colors={colors} bursts={bursts} onHover={onHover} onSelect={onSelectCore} />
        {result.processes.map((p) => (
          <ProcessCube key={p.pid} pid={p.pid} color={colors[p.pid]} layout={layout} focus={command.type === 'core' ? command.id : null} frame={frame} registry={registry} onHover={onHover} />
        ))}
      </Shadowed>
      <CameraRig command={command} layout={layout} registry={registry} reduced={reducedMotion} />
      {!lowGraphics && (
        <Suspense fallback={null}>
          <Effects intensity={0.45} threshold={0.55} />
        </Suspense>
      )}
    </Canvas>
  )
}
