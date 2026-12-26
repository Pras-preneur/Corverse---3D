// The parts inside one core, on a 1.75 x 1.75 tile.
// [id, label, x, z, width, depth, height, kind]
export const UNITS = [
  ['l1i', 'L1 instruction cache', -0.45, -0.73, 0.78, 0.21, 0.09, 'memory'],
  ['fetch', 'Fetch', 0.42, -0.73, 0.74, 0.21, 0.15, 'logic'],
  ['branch', 'Branch predictor', -0.45, -0.49, 0.78, 0.21, 0.12, 'logic'],
  ['decode', 'Decode', 0.42, -0.49, 0.74, 0.21, 0.19, 'logic'],
  ['uop', 'Micro-op cache', -0.45, -0.25, 0.78, 0.21, 0.09, 'memory'],
  ['rename', 'Rename', 0.42, -0.25, 0.74, 0.21, 0.14, 'logic'],
  ['rob', 'Reorder buffer', -0.45, -0.01, 0.78, 0.21, 0.12, 'registers'],
  ['sched', 'Scheduler', 0.42, -0.01, 0.74, 0.21, 0.18, 'logic'],
  ['alu1', 'ALU', -0.65, 0.25, 0.36, 0.25, 0.25, 'logic'],
  ['alu2', 'ALU', -0.25, 0.25, 0.36, 0.25, 0.25, 'logic'],
  ['agu', 'Address', 0.11, 0.25, 0.28, 0.25, 0.17, 'logic'],
  ['fpu', 'FPU / Vector', 0.57, 0.25, 0.54, 0.25, 0.22, 'logic'],
  ['regs', 'Registers', -0.45, 0.51, 0.78, 0.21, 0.17, 'registers'],
  ['lsu', 'Load / Store', 0.13, 0.51, 0.3, 0.21, 0.13, 'logic'],
  ['l1d', 'L1 data cache', 0.6, 0.51, 0.52, 0.21, 0.09, 'memory'],
  ['l2', 'L2 cache', 0, 0.76, 1.68, 0.2, 0.07, 'memory'],
]

// The route an instruction takes, as unit ids.
export const PIPELINES = [
  ['l1i', 'fetch', 'decode', 'rename', 'sched', 'alu1', 'regs'],
  ['l1i', 'fetch', 'decode', 'rename', 'sched', 'alu2', 'regs'],
  ['uop', 'rename', 'sched', 'fpu', 'rob'],
  ['l2', 'l1d', 'lsu', 'regs'],
  ['regs', 'agu', 'lsu', 'l1d'],
]

const byId = Object.fromEntries(UNITS.map((u) => [u[0], u]))

// Point `t` (0 to 1) of the way along a pipeline, written into `out`.
export function alongPipeline(path, t, out) {
  const scaled = Math.min(t, 0.999) * (path.length - 1)
  const i = Math.floor(scaled)
  const f = scaled - i
  const a = byId[path[i]]
  const b = byId[path[i + 1]]
  return out.set(a[2] + (b[2] - a[2]) * f, Math.max(a[6], b[6]) + 0.05 + Math.sin(f * Math.PI) * 0.08, a[3] + (b[3] - a[3]) * f)
}
