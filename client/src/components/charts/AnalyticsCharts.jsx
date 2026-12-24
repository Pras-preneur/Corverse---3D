import { useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { coreTimes, processTimes, sample, stateCounts, timeTicks } from './data.js'
import { axis, CHART, tooltip } from './theme.js'

const gap = { stroke: CHART.surface, strokeWidth: 2 }
const grid = <CartesianGrid stroke={CHART.grid} />

// Our own legend: it keeps stacking order and shows fill colours for areas too.
const Key = ({ series }) => (
  <ul className="mt-1 flex flex-wrap justify-center gap-4 text-xs text-slate-300">
    {series.map(([key, name, color]) => (
      <li key={key} className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm" style={{ background: color }} aria-hidden="true" />
        {name}
      </li>
    ))}
  </ul>
)

// Horizontal stacked bars, one row per process or core.
function StackedRows({ data, category, series }) {
  return (
    <>
    <ResponsiveContainer width="100%" height={data.length * 30 + 40}>
      <BarChart data={data} layout="vertical" barSize={18} margin={{ right: 12 }}>
        <CartesianGrid stroke={CHART.grid} horizontal={false} />
        <XAxis type="number" {...axis} allowDecimals={false} />
        <YAxis type="category" dataKey={category} width={64} interval={0} {...axis} />
        <Tooltip {...tooltip} />
        {series.map(([key, name, fill]) => <Bar key={key} dataKey={key} name={name} stackId="time" fill={fill} {...gap} />)}
      </BarChart>
    </ResponsiveContainer>
    <Key series={series} />
    </>
  )
}

export const ProcessTimeChart = ({ metrics }) => (
  <StackedRows data={processTimes(metrics)} category="pid" series={[['executing', 'Executing', CHART.blue], ['waiting', 'Waiting', CHART.amber]]} />
)

export const CoreTimeChart = ({ metrics }) => (
  <StackedRows data={coreTimes(metrics)} category="core" series={[['busy', 'Busy', CHART.blue], ['switching', 'Switching', CHART.amber], ['idle', 'Idle', CHART.muted]]} />
)

const STATE_SERIES = [
  ['completed', 'Completed', CHART.green],
  ['running', 'Running', CHART.blue],
  ['ready', 'Ready', CHART.amber],
  ['new', 'New', CHART.muted],
]

export function StateChart({ result }) {
  const { rows: data, every } = sample(stateCounts(result))
  const [open, setOpen] = useState(false)
  return (
    <>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data} margin={{ right: 12 }}>
          {grid}
          <XAxis dataKey="time" type="number" domain={[0, result.metrics.makespan]} ticks={timeTicks(result.metrics.makespan)} {...axis} />
          <YAxis width={32} allowDecimals={false} {...axis} />
          <Tooltip {...tooltip} cursor={{ stroke: 'var(--chart-text)' }} labelFormatter={(t) => `t = ${t}`} />
          {STATE_SERIES.map(([key, name, color]) => <Area key={key} type="stepAfter" dataKey={key} name={name} stackId="state" fill={color} fillOpacity={0.85} {...gap} />)}
        </AreaChart>
      </ResponsiveContainer>
      <Key series={STATE_SERIES} />
      {every > 1 && <p className="mt-1 text-xs text-slate-500">Long run: showing every {every}th time unit.</p>}
      <details className="mt-2 text-sm" onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary className="cursor-pointer text-slate-400">Show as table</summary>
        <div className="mt-2 max-h-60 overflow-auto">
          <table className="data">
            <thead><tr><th>t</th>{STATE_SERIES.map(([key, name]) => <th key={key}>{name}</th>)}</tr></thead>
            <tbody>
              {open && data.map((row) => <tr key={row.time}><td>{row.time}</td>{STATE_SERIES.map(([key]) => <td key={key}>{row[key]}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}
