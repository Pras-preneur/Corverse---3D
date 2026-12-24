// Deeper shades of the site's ice blue, amber and rose, checked with the dataviz
// palette validator on the dark surface.
// Neutrals are CSS variables so charts follow the theme.
export const CHART = {
  blue: '#3D97C2',
  amber: '#C98220',
  green: '#C9578A',
  muted: 'var(--chart-muted)', // for "nothing happening": New processes, idle cores
  surface: 'var(--color-surface)',
  grid: 'var(--chart-grid)',
}

export const axis = { stroke: 'var(--chart-axis)', tick: { fill: 'var(--chart-text)', fontSize: 12 }, tickLine: false }

export const tooltip = {
  contentStyle: { background: 'var(--color-surface)', border: '1px solid var(--chart-axis)', borderRadius: 10, fontSize: 12 },
  labelStyle: { color: 'var(--color-ink)' },
  itemStyle: { color: 'var(--color-ink)' },
  cursor: { fill: 'var(--chart-cursor)' },
}
