# Build plan

| Stage | Work | Status |
|---|---|---|
| 1 | Folder structure and project setup | Done |
| 2 | Scheduling engine and tests | Done |
| 3 | Design system, navigation, pages | Done |
| 4 | 3D scene, connected to the timeline | Done |
| 5 | Gantt chart, comparison, analytics | Done |
| 6 | Learn content and quizzes | Done |
| 7 | API and MySQL database | Done |
| 8 | Testing, optimisation, README | Done |

## Folder structure (target)

Folders appear as their stage is built.

    client/
      src/
        engine/        pure JS scheduler: algorithms, timeline, snapshots, metrics
        store/         Zustand simulation and playback state
        scene/         React Three Fiber: motherboard, cores, queue, animations, camera
        components/    ui, layout, controls, gantt, charts
        pages/         one file per route
        content/       lessons, algorithm cards, quizzes, sample workloads
        services/      API client with offline fallback
        styles/        Tailwind theme
      tests/           Vitest
    server/
      src/
        routes/        REST endpoints
        validation/    request checks
        db/            MySQL pool, schema.sql, queries
    docs/              spec and plan

## Data flow

    processes + settings -> engine -> timeline (events + snapshots)
                                        |-> 3D scene
                                        |-> Gantt chart
                                        |-> event log
                                        |-> analytics and comparison
