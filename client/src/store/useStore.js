import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_OPTIONS, playback as pb } from '../engine/index.js'
import { SAMPLES } from '../content/samples.js'

const newId = () => crypto.randomUUID()
const withIds = (processes) => processes.map((p) => ({ ...p, id: newId() }))

export const useStore = create(
  persist(
    (set) => ({
      processes: withIds(SAMPLES[0].processes),
      options: { ...DEFAULT_OPTIONS },
      saved: [],
      view: '3d',
      lowGraphics: null, // null means decide from the screen size
      playback: pb.createPlayback(0),
      ran: null, // the inputs last run on the Simulator page; not saved

      setView: (view) => set({ view }),
      run: () => set((s) => ({ ran: { processes: s.processes, options: s.options } })),
      setLowGraphics: (lowGraphics) => set({ lowGraphics }),
      setOptions: (patch) => set((s) => ({ options: { ...s.options, ...patch } })),
      setProcesses: (processes) => set({ processes: withIds(processes) }),
      updateProcess: (id, patch) =>
        set((s) => ({ processes: s.processes.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      removeProcess: (id) => set((s) => ({ processes: s.processes.filter((p) => p.id !== id) })),
      addProcess: () =>
        set((s) => {
          const used = new Set(s.processes.map((p) => p.pid))
          let n = 1
          while (used.has(`P${n}`)) n += 1
          return { processes: [...s.processes, { id: newId(), pid: `P${n}`, arrival: 0, burst: 4, priority: 1 }] }
        }),

      saveSimulation: (name) =>
        set((s) => ({
          saved: [{ id: newId(), name, createdAt: new Date().toISOString(), processes: s.processes, options: s.options }, ...s.saved],
        })),
      // Loads a saved workload, from this browser or the database.
      applySimulation: ({ processes, options }) => set({ processes: withIds(processes), options: { ...DEFAULT_OPTIONS, ...options } }),
      renameSimulation: (id, name) =>
        set((s) => ({ saved: s.saved.map((x) => (x.id === id ? { ...x, name } : x)) })),
      deleteSimulation: (id) => set((s) => ({ saved: s.saved.filter((x) => x.id !== id) })),

      // Playback: apply one of the engine's pure transitions, e.g. control('play').
      load: (end) => set({ playback: pb.createPlayback(end) }),
      control: (action, arg) => set((s) => ({ playback: pb[action](s.playback, arg) })),
    }),
    {
      name: 'coreverse',
      version: 1,
      partialize: ({ processes, options, saved, view, lowGraphics }) => ({ processes, options, saved, view, lowGraphics }),
    },
  ),
)
