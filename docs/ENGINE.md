# Scheduling engine

`client/src/engine` is pure JavaScript.

    import { simulate, playback } from './engine/index.js'

    const result = simulate(processes, { algorithm: 'rr', cores: 2, quantum: 2 })
    // result.snapshots  state at each time unit (describes [t, t + 1))
    // result.events     plain-language log
    // result.segments   Gantt bars
    // result.metrics    averages, per-process and per-core figures

At each time unit the order is: completions, arrivals, aging, preemption, dispatch.

## Choices made where the spec is silent

Change any of these if your course teaches it differently.

- **Context switch:** counted when a core loads a process different from the last one it ran. The first load on a core is free.
- **Switch overhead:** the process stays Ready (reserved by its core) until the switch ends. A switching core cannot be preempted.
- **Progress guarantee:** a process runs at least 1 unit before priority preemption can remove it, so large overhead with fast aging cannot loop forever.
- **Aging:** the boost is earned while waiting, kept while running and cleared on preemption.
- **Round Robin with several cores:** whether anything is waiting is checked once per time unit, so cores whose quantum expires together all rejoin in core ID order. A process may move to another core.
- **Choosing whom to preempt:** the lowest-priority running process; ties go against the latest arrival.
- **Limits:** 50 processes, arrival up to 1000, burst and quantum up to 100, switch overhead up to 10.
