// Where everything sits on the board. Pure functions of the engine's output.
export const CORE_SPACING = 2.2
export const CUBE = 0.6
const SLOT = 0.85
const PER_COLUMN = 6

export function boardLayout(coreCount, processCount) {
  const columns = Math.ceil(Math.sqrt(coreCount))
  const rows = Math.ceil(coreCount / columns)
  const cores = Array.from({ length: coreCount }, (_, i) => [
    ((i % columns) - (columns - 1) / 2) * CORE_SPACING,
    0,
    (Math.floor(i / columns) - (rows - 1) / 2) * CORE_SPACING,
  ])

  const sideColumns = Math.max(2, Math.ceil(processCount / PER_COLUMN))
  const zoneWidth = sideColumns * SLOT + 0.4
  const zoneDepth = PER_COLUMN * SLOT + 0.4
  const coreHalf = (columns * CORE_SPACING) / 2
  // Ready sits left of the cores, New beyond it, Completed on the right.
  const readyX = -(coreHalf + 0.8 + zoneWidth / 2)
  const zones = {
    new: { center: [readyX - zoneWidth - 0.5, 0], size: [zoneWidth, zoneDepth] },
    ready: { center: [readyX, 0], size: [zoneWidth, zoneDepth] },
    completed: { center: [coreHalf + 0.8 + zoneWidth / 2, 0], size: [zoneWidth, zoneDepth] },
  }

  const left = zones.new.center[0] - zoneWidth / 2 - 0.6
  const right = zones.completed.center[0] + zoneWidth / 2 + 0.6
  const depth = Math.max(zoneDepth, rows * CORE_SPACING) + 1.2
  return { cores, zones, coreHalf, bounds: { left, right, width: right - left, depth, centerX: (left + right) / 2 } }
}

// Slot 0 is the column nearest the cores for New and Ready.
export function slotPosition(layout, zone, index) {
  const { center, size } = layout.zones[zone]
  const column = Math.floor(index / PER_COLUMN)
  const direction = zone === 'completed' ? 1 : -1
  return [
    center[0] - direction * (size[0] / 2 - 0.2 - SLOT / 2) + direction * column * SLOT,
    0.45,
    ((index % PER_COLUMN) - (PER_COLUMN - 1) / 2) * SLOT,
  ]
}

export const onCorePosition = (layout, coreId) => {
  const [x, , z] = layout.cores[coreId - 1]
  return [x, 0.95, z]
}

// Target position and zone of every process in one snapshot.
export function placeProcesses(layout, snapshot, processes, completionOrder) {
  const places = {}
  for (const { id, pid } of snapshot.cores) {
    if (pid) places[pid] = { zone: 'core', core: id, position: onCorePosition(layout, id) }
  }
  snapshot.ready.forEach((pid, i) => {
    places[pid] = { zone: 'ready', position: slotPosition(layout, 'ready', i) }
  })
  processes
    .filter((p) => snapshot.processes[p.pid].state === 'new')
    .sort((a, b) => a.arrival - b.arrival)
    .forEach((p, i) => {
      places[p.pid] = { zone: 'new', position: slotPosition(layout, 'new', i) }
    })
  completionOrder
    .filter((pid) => snapshot.processes[pid].state === 'completed')
    .forEach((pid, i) => {
      places[pid] = { zone: 'completed', position: slotPosition(layout, 'completed', i) }
    })
  return places
}

export function groupByTime(events) {
  const map = new Map()
  for (const event of events) {
    if (!map.has(event.time)) map.set(event.time, [])
    map.get(event.time).push(event)
  }
  return map
}

export const completionOrder = (events) => events.filter((e) => e.type === 'complete').map((e) => e.pid)
