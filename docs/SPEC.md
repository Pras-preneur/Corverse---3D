# CoreVerse 3D: specification

Master development prompt dated 24 December 2026.

## 1. Role and goal
Build CoreVerse 3D, an animated, interactive website that teaches and simulates multi-core process scheduling. A visitor should be able to read about a concept, watch it happen in 3D, experiment with it and compare the results.

Priorities, in order: scheduling correctness, animated 3D experience, attractive multi-page frontend, educational content, analytics, database.

## 2. Technology stack
- React with Vite, JavaScript (ES6+), React Router, Tailwind CSS
- Three.js with React Three Fiber, Drei and postprocessing (subtle bloom only)
- Framer Motion for page and interface animation
- Zustand for simulation state
- Recharts for graphs, plus a custom Gantt chart
- Node.js, Express, MySQL
- Vitest for scheduling tests
- Stable, mutually compatible versions

## 3. Visual design
- Mood: a futuristic chip laboratory that feels calm, premium and readable.
- Colours: background #070B17, surfaces #10172A, electric blue #3B82F6, cyan #22D3EE, violet #8B5CF6, green #34D399 (completed), amber #FBBF24 (ready).
- Type: Space Grotesk for headings, Inter for text, JetBrains Mono for numbers and process IDs.
- Components: glass panels with thin borders, soft glow on active items only, large headings, generous spacing.
- Motion: page fade and slide transitions, scroll-triggered reveals, counting statistics, hover lift on cards. Respect reduced motion.
- Responsive: desktop, tablet, mobile. On mobile, controls move to a bottom sheet and 3D effects are reduced.

## 4. Pages
Each page has its own route, a clear heading and real content. No empty or placeholder pages.

| Page | Route | Contents |
|---|---|---|
| Home | / | Animated 3D chip hero, short pitch, feature cards, "How it works" scroll story, buttons to Learn and Simulator |
| Learn | /learn | Topic chapters from section 7, each with a small animation and a quick quiz |
| Algorithms | /algorithms | One card and detail view per algorithm: idea, steps, strengths, weaknesses, mini demo |
| Simulator | /simulator | Full-screen 3D processor, controls, ready queue, event log, Gantt chart |
| Processes | /processes | Add, edit, delete, sample sets, import and export |
| Compare | /compare | The same workload run through every algorithm, side by side |
| Analytics | /analytics | Metrics, per-core utilization, workload and state charts |
| History | /history | Saved simulations: open, replay, rename, delete |
| About | /about | Method, assumptions, metric formulas, limitations, installation |

Transparent top navigation bar on Home; collapsible sidebar on the tool pages.

## 5. The animated 3D tool

### Scene
A motherboard with a central processor whose cores are separate raised blocks (2, 4, 8 or a custom number from 1 to 16, in a grid). Around it: a Ready Queue dock, glowing circuit pathways and a Completed tray. Processes not yet arrived wait in a faded "New" area.

### Animations
- Arrival: the process cube materialises and slides into the ready queue.
- Dispatch: it travels along a light trail to its assigned core.
- Execution: the core lights up, a progress ring fills and remaining time counts down.
- Preemption: the cube flashes amber and returns to the queue with its progress kept.
- Context switch: a short pulse on the core; takes simulation time only if switch overhead is enabled.
- Completion: a small burst, then the cube flies to the Completed tray.
- Idle: the core dims and breathes slowly.

### Interaction
Rotate, zoom, pan. Hover a core or process for details. Click a core to focus the camera and open its history. Camera presets (overview, top, queue, follow process) and a reset button.

### Controls
Start, pause, resume, restart, reset, next step, previous step, a timeline scrubber, speeds 0.25x to 4x. Show the clock, ready queue, core allocations and a plain-language event log, e.g. "t=4: Core 2 is free. P4 has the shortest burst in the ready queue, so it is dispatched."

### Architecture rule
The scheduling engine is pure JavaScript with no React or Three.js code. It produces a timeline of events and state snapshots. The 3D scene, Gantt chart, log and analytics all read from that one timeline. Stepping backwards reads an earlier snapshot.

### Performance
Aim for 60 fps on an ordinary laptop. Reuse geometry and materials, avoid React state updates every frame, offer a low-graphics mode and a 2D fallback if WebGL is unavailable.

## 6. Scheduling rules
FCFS, non-preemptive SJF, Round Robin (configurable quantum), Priority (preemptive and non-preemptive, with optional aging).

- One global ready queue. When several cores are free, fill the lowest core ID first.
- Time values are whole units. Arrival >= 0; burst and quantum > 0. PIDs are unique.
- Ties are broken by arrival time, then PID. Round Robin uses queue order.
- In Round Robin, processes arriving at time t join the queue before a process preempted at time t. Simultaneous preemptions rejoin in core ID order. If a quantum expires and nothing is waiting, the process continues without a context switch.
- Priority: lower number means higher priority by default; the user can reverse this. Aging improves a waiting process by one level every N units (configurable).
- A process runs on at most one core; a core runs at most one process.
- States: New, Ready, Running, Completed. "Waiting for the CPU" means Ready. Add Blocked only if I/O is implemented.

## 7. Website content
Put this on the Learn and Algorithms pages and expand each item with an example and animation.

- CPU and core: The CPU carries out program instructions. A core is an execution unit inside it that runs its own stream of instructions.
- Multi-core processing: Several cores work at the same time, so several processes can make progress in the same instant.
- Process: A program in execution, with its own state and resources.
- Scheduling: The operating system's method for choosing which ready process gets a core, and when.
- Ready queue: The processes that can run now but are waiting for a core.
- Context switch: Saving one process's state and loading another's. It costs time that does no useful program work.
- Preemptive and non-preemptive: A preemptive scheduler can interrupt a running process. A non-preemptive one waits until it finishes or blocks.
- FCFS: Simple and predictable, but a long job can delay the short ones behind it.
- SJF: Favours short jobs and often lowers waiting time, but needs burst estimates and can starve long jobs.
- Round Robin: Gives everyone regular turns. A small quantum improves response but adds switching; a large one behaves like FCFS.
- Priority: Runs important work first. Low-priority work can starve, which aging prevents.
- Load balancing: Spreading work so that some cores are not overloaded while others sit idle.

Include a note that real operating systems usually use per-core queues and more complex policies, and that this simulator is a teaching model.

## 8. Analytics
Calculate everything from the engine's timeline:

- Turnaround = completion - arrival
- Waiting = turnaround - burst (includes any switch overhead the process waits through)
- Response = first start - arrival
- Makespan = last completion - time 0
- Utilization = busy execution time / (cores x makespan) x 100

Also show averages, per-core utilization and idle time, context switches and load imbalance (highest minus lowest core busy time). Never state that one algorithm is always best.

## 9. Database and API
MySQL tables for simulations, processes, results and timeline events. Express REST endpoints to create, list, open, update, delete and compare simulations. Validate input, use parameterized queries, keep credentials in environment variables. The simulator must still work if the database is offline.

## 10. Acceptance test
2 cores, no switch overhead. P1 (arrival 0, burst 5), P2 (1, 3), P3 (2, 8), P4 (3, 2).

| Algorithm | Completion P1, P2, P3, P4 | Avg waiting | Avg turnaround | Avg response | Utilization |
|---|---|---|---|---|---|
| FCFS | 5, 4, 12, 7 | 1.00 | 5.50 | 1.00 | 75.0% |
| SJF | 5, 4, 13, 6 | 1.00 | 5.50 | 1.00 | 69.2% |
| Round Robin, q=2 | 7, 6, 12, 6 | 1.75 | 6.25 | 0.25 | 75.0% |

Also test a single process, simultaneous arrivals, idle gaps, more cores than processes, equal priorities, both priority modes, aging, and pause, resume and restart.

## 11. Build order
1. Plan the folder structure and set up the project.
2. Build and test the scheduling engine.
3. Build the design system, navigation and pages.
4. Build the 3D scene, then connect it to the timeline.
5. Add the Gantt chart, comparison and analytics.
6. Write the Learn content and quizzes.
7. Add the API and database.
8. Test, optimise and write the README.

After each stage, run the project, report what works and what does not, and fix errors before continuing. Do not fake results or hardcode metrics.
