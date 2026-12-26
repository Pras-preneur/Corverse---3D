# CoreVerse 3D

An interactive website that teaches and simulates multi-core process scheduling. Read about an idea, watch it run on a 3D processor, change the settings and compare the results.

## Features

- **Look:** dark "Crystal Coral" theme with an animated 3D processor behind every page; a Home page with a live mini simulator, algorithm comparison, quiz and FAQ.
- **Algorithms:** FCFS, Shortest Job First, Round Robin and Priority (preemptive or not, with aging), on 1 to 16 cores, with optional context switch overhead.
- **Simulator page:** a short introduction, editable processes, a Run simulation button, step-by-step output and a final results table.
- **Processor story:** the Home page opens a CPU as you scroll, down to the units inside one core.
- **3D simulator:** dispatch, execution, preemption, context switch and completion animations; camera presets; core history; playback from 0.25x to 4x; a 2D view where 3D isn't available.
- **Analysis:** Gantt chart, plain-language event log, waiting, turnaround and response times, utilization, load imbalance and comparison graphs.
- **Learning:** 12 chapters with animations and quizzes.
- **Saving:** MySQL or MariaDB, with the browser as fallback; import and export as JSON or CSV.

## Requirements

- Node.js 22.22 or newer (24 recommended)
- A current browser; WebGL 2 for the 3D view
- Optional: MySQL or MariaDB, for saving to a database

## Quick start

    npm install
    npm run dev

Open http://localhost:5173. The API runs on port 4000. The simulator works without a database.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Web app and API with live reload |
| `npm test` | Engine, app and server tests |
| `npm run build` | Production build in `client/dist` |
| `npm run preview` | Serves that build on http://localhost:4173 (run `npm start` as well for the API) |
| `npm start` | API only |
| `npm run db:setup` | Creates the database and tables |

## Database (optional)

1. Start the server. With XAMPP, start **MySQL** in the XAMPP Control Panel.
2. Copy `server/.env.example` to `server/.env` and fill in the account. A default XAMPP install uses `DB_USER=root` with an empty password. For anything shared, create a separate account limited to the `coreverse` database.
3. Run `npm run db:setup`, then restart `npm run dev`.

| Variable | Default | Meaning |
|---|---|---|
| `API_HOST`, `API_PORT` | `127.0.0.1`, `4000` | Where the API listens |
| `DB_HOST`, `DB_PORT` | `127.0.0.1`, `3306` | Database server |
| `DB_USER`, `DB_PASSWORD` | `coreverse`, empty | Database account |
| `DB_NAME` | `coreverse` | Database name |

If you change `API_PORT`, change the proxy target in `client/vite.config.js` to match.

### API

| Method | Path | Purpose |
|---|---|---|
| GET | /api/health | Server and database status |
| GET | /api/simulations | List (newest 200) |
| POST | /api/simulations | Create: `{ name, processes, options }` |
| GET | /api/simulations/:id | Open, with results and timeline events |
| PATCH | /api/simulations/:id | Rename or replace the workload |
| DELETE | /api/simulations/:id | Delete |
| POST | /api/simulations/compare | `{ ids }`, 2 to 6 saved runs |

The server calculates all results itself. There are no user accounts, so the API listens only on your own computer; don't expose it to a network as it is.

## Testing

`npm test` runs without a database. To include the database tests, point them at a running server; they create and then drop a database called `coreverse_test`.

    # PowerShell
    $env:TEST_DB_PORT = "3306"; $env:TEST_DB_USER = "root"; npm test

The acceptance table from the specification is in `client/tests/acceptance.test.js`.

## How it works

The engine in `client/src/engine` is plain JavaScript. It produces one timeline, and the 3D scene, Gantt chart, log, analytics and database all read from it, so they cannot disagree. See [docs/ENGINE.md](docs/ENGINE.md) for the scheduling rules and the choices made where the specification was silent, and [docs/SPEC.md](docs/SPEC.md) for the specification.

    client/src/  engine, scene (3D), pages, components, content, store, services
    client/tests/
    server/src/  routes, validation, db
    server/tests/

## Limitations

- A teaching model: one global ready queue and no I/O. Real operating systems usually use per-core queues and more complex policies.
- Up to 50 processes and 16 cores; burst and quantum up to 100.
- With many cores or processes, labels in the 3D overview are small. Zoom in, follow a process or use full screen.
- There are eight process colours, so they repeat beyond eight processes.
- Very long runs are shown in sections: the Gantt chart 200 time units at a time, the log its latest 200 entries, and the state graph sampled.
- The Three.js download is about 900 kB (240 kB compressed).
- Tested with MariaDB 10.4; not yet with Oracle MySQL.

## Troubleshooting

- **"Port 5173 is already in use":** another copy is running. Stop it first.
- **"The database is offline":** check the server is running and `server/.env` is correct, run `npm run db:setup`, then restart.
- **Blank or slow 3D view:** switch graphics to low, or use the 2D view.
