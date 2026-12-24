// One metric across the algorithms. A single series, so the title names it and no legend is needed.
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { axis, CHART, tooltip } from './theme.js'

export default function MetricChart({ title, better, data, digits }) {
  const format = (value) => Number(value).toFixed(digits)
  return (
    <figure className="glass p-4">
      <figcaption className="mb-2">
        <span className="font-semibold">{title}</span>
        <span className="block text-xs text-slate-500">{better === 'min' ? 'Lower is better' : 'Higher is better'}</span>
      </figcaption>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} margin={{ top: 18 }}>
          <CartesianGrid stroke={CHART.grid} vertical={false} />
          <XAxis dataKey="name" interval={0} {...axis} />
          <YAxis width={32} {...axis} />
          <Tooltip {...tooltip} formatter={(value) => [format(value), title]} />
          <Bar dataKey="value" fill={CHART.blue} maxBarSize={36} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="value" position="top" formatter={format} fill="var(--chart-text)" fontSize={11} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </figure>
  )
}
