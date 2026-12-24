// For each topic: a longer explanation, an engine-driven animation and a quiz.
// `answer` is the index of the correct option.
const rows = (list) => list.map(([pid, arrival, burst, priority = 1]) => ({ pid, arrival, burst, priority }))
const run = (label, processes, options) => ({ label, processes: rows(processes), options })
const q = (question, options, answer, why) => ({ question, options, answer, why })

const CONVOY = [['P1', 0, 8], ['P2', 0, 2], ['P3', 0, 2]]
const TURNS = [['P1', 0, 5], ['P2', 0, 3]]
const AGING = [['LOW', 0, 2, 5], ['H0', 0, 2, 2], ['H1', 2, 2, 2], ['H2', 4, 2, 2], ['H3', 6, 2, 2]]

export const LESSONS = {
  cpu: {
    more: 'Each core fetches and executes its own instructions. A core works on one process at a time, so anything else that is ready has to wait.',
    watch: 'One core runs two processes, one after the other.',
    runs: [run('One core', [['P1', 0, 3], ['P2', 0, 3]], { cores: 1 })],
    quiz: [
      q('How many processes can one core in this simulator run at the same instant?', ['One', 'Two', 'As many as are ready'], 0, 'A core runs at most one process at a time.'),
      q('What is a core?', ['A queue of waiting processes', 'An execution unit inside the CPU', 'A program on disk'], 1, 'The CPU contains one or more cores, each able to execute instructions.'),
    ],
  },
  multicore: {
    more: 'Adding cores lets independent processes overlap. A single process here still uses only one core, so extra cores do not shorten one job.',
    watch: 'The same four jobs on one core and on four.',
    runs: [1, 4].map((cores) => run(`${cores} core${cores > 1 ? 's' : ''}`, [['P1', 0, 4], ['P2', 0, 4], ['P3', 0, 4], ['P4', 0, 4]], { cores })),
    quiz: [
      q('Four 4-unit processes arrive together. When do they all finish on four cores?', ['t = 1', 't = 4', 't = 16'], 1, 'Each gets its own core and they run in parallel.'),
      q('One 8-unit process runs alone. What does a second core change in this model?', ['It finishes at t = 4', 'Nothing about its finish time', 'It finishes at t = 16'], 1, 'A process runs on at most one core at a time.'),
    ],
  },
  process: {
    more: 'A process moves through states. It is New before it arrives, Ready while it waits for a core, Running while it executes and Completed when its work is done.',
    watch: 'Follow P2 through the four states.',
    track: 'P2',
    runs: [run('One core', [['P1', 0, 3], ['P2', 1, 3]], { cores: 1 })],
    quiz: [
      q('A process has arrived but every core is busy. Which state is it in?', ['New', 'Ready', 'Running'], 1, 'Waiting for the CPU means Ready.'),
      q('Which best describes a process?', ['A program in execution', 'A file of source code', 'A part of the processor'], 0, 'A process is a running instance of a program, with its own state.'),
    ],
  },
  scheduling: {
    more: 'The scheduler only chooses among processes that are ready now. Different rules can pick differently from the same queue.',
    watch: 'When P1 finishes, two processes are waiting. The rules choose differently.',
    runs: [run('Arrival order', [['P1', 0, 3], ['P2', 1, 6], ['P3', 2, 2]], { cores: 1 }), run('Shortest job', [['P1', 0, 3], ['P2', 1, 6], ['P3', 2, 2]], { cores: 1, algorithm: 'sjf' })],
    quiz: [
      q('What does a scheduler decide?', ['How long a program’s code is', 'Which ready process gets a core, and when', 'How many cores the chip has'], 1, 'Scheduling is the choice of who runs next.'),
      q('Can a scheduler dispatch a process that has not arrived?', ['Yes, if it is short', 'Yes, if it has high priority', 'No'], 2, 'Only ready processes can be chosen.'),
    ],
  },
  ready: {
    more: 'This simulator keeps one global ready queue shared by every core. When several cores are free, the lowest core number is filled first.',
    watch: 'Six processes and four cores: two have to queue.',
    runs: [run('Four cores', [1, 2, 3, 4, 5, 6].map((n) => [`P${n}`, 0, 3]), { cores: 4 })],
    quiz: [
      q('Six processes are ready and there are four idle cores. How many stay in the queue after dispatch?', ['0', '2', '4'], 1, 'Four are dispatched and two wait.'),
      q('Which processes are in the ready queue?', ['Those that could run now but have no core', 'Those that have finished', 'Those that have not arrived'], 0, 'Ready means able to run, waiting only for a core.'),
    ],
  },
  switch: {
    more: 'Here a switch is counted when a core loads a different process from the one it ran last. The first load on a core is free.',
    watch: 'The second run spends 2 units switching before P2 can start.',
    runs: [run('No switch cost', [['P1', 0, 3], ['P2', 0, 3]], { cores: 1 }), run('Switch cost 2', [['P1', 0, 3], ['P2', 0, 3]], { cores: 1, switchOverhead: 2 })],
    quiz: [
      q('P1 and P2 each need 2 units on one core. With a switch cost of 1, when does P2 finish?', ['t = 4', 't = 5', 't = 6'], 1, 'P1 runs for 2, the switch takes 1, then P2 runs for 2.'),
      q('What useful program work is done during a context switch?', ['Half as much as usual', 'The same as usual', 'None'], 2, 'The time goes on saving and loading state.'),
    ],
  },
  preemption: {
    more: 'Preemption lets urgent or waiting work get a core sooner, at the price of more context switches. A preempted process keeps the progress it has made.',
    watch: 'HIGH arrives at t = 2. Only the preemptive scheduler interrupts LOW.',
    runs: [false, true].map((preemptive) => run(preemptive ? 'Preemptive' : 'Non-preemptive', [['LOW', 0, 5, 3], ['HIGH', 2, 2, 1]], { cores: 1, algorithm: 'priority', preemptive })),
    quiz: [
      q('A preempted process returns to the ready queue. What happens to its progress?', ['It is kept', 'It starts again from zero', 'It is marked Completed'], 0, 'Only the remaining time still has to run.'),
      q('Which of these is preemptive?', ['First Come First Serve', 'Round Robin', 'Shortest Job First as used here'], 1, 'Round Robin interrupts a process when its quantum ends.'),
    ],
  },
  fcfs: {
    more: 'When a long job is first, every job behind it waits for all of it. This is known as the convoy effect.',
    watch: 'P1 is long, so P2 and P3 queue behind it.',
    runs: [run('FCFS', CONVOY, { cores: 1 })],
    quiz: [
      q('Bursts 8, 2 and 2 arrive together in that order on one core. What is the average waiting time under FCFS?', ['2', '6', '10'], 1, 'The waits are 0, 8 and 10, so the average is 6.'),
      q('Under FCFS, can a short job overtake a long one that arrived earlier on a single core?', ['Yes', 'Only with a small quantum', 'No'], 2, 'Order of arrival decides.'),
    ],
  },
  sjf: {
    more: 'The version here is non-preemptive: once a job starts it runs to the end. Real systems cannot know burst times exactly and have to estimate them.',
    watch: 'The same jobs as FCFS, shortest first.',
    runs: [run('SJF', CONVOY, { cores: 1, algorithm: 'sjf' })],
    quiz: [
      q('Bursts 8, 2 and 2 arrive together on one core. What is the average waiting time under SJF?', ['2', '4', '6'], 0, 'The short jobs run first: waits are 4, 0 and 2.'),
      q('Which jobs can starve under SJF?', ['Short ones', 'Long ones', 'None'], 1, 'A steady stream of shorter jobs keeps going first.'),
    ],
  },
  rr: {
    more: 'If a quantum ends and nothing is waiting, the process simply continues, with no context switch.',
    watch: 'With a quantum of 2, P1 and P2 take turns.',
    runs: [run('Quantum 2', TURNS, { cores: 1, algorithm: 'rr', quantum: 2 })],
    quiz: [
      q('A 5-unit job runs with quantum 2. How long are its turns?', ['2, 2 and 1', '5', '1, 2 and 2'], 0, 'It uses full quanta until less than 2 units remain.'),
      q('What does a very large quantum behave like?', ['Shortest Job First', 'First Come First Serve', 'Priority scheduling'], 1, 'No process is interrupted, so they run in queue order.'),
    ],
  },
  priority: {
    more: 'By default a lower number means higher priority, and you can reverse that. Aging raises a waiting process one level every few units.',
    watch: 'LOW keeps losing to newcomers until aging lifts it.',
    runs: [0, 1].map((agingInterval) => run(agingInterval ? 'With aging' : 'Without aging', AGING, { cores: 1, algorithm: 'priority', agingInterval })),
    quiz: [
      q('With default settings, which priority number runs first?', ['1', '5', 'Whichever arrived last'], 0, 'Lower numbers mean higher priority.'),
      q('What problem does aging prevent?', ['Context switches', 'Starvation', 'Idle cores'], 1, 'A long-waiting process eventually outranks newcomers.'),
    ],
  },
  balance: {
    more: 'A shared queue keeps idle cores supplied, but it cannot split one job. The order jobs run in still affects how evenly the work lands.',
    watch: 'The same three jobs in two orders. Compare the load imbalance.',
    showImbalance: true,
    runs: [run('Long job last', [['A', 0, 2], ['B', 0, 2], ['C', 0, 8]], { cores: 2 }), run('Long job first', [['C', 0, 8], ['A', 1, 2], ['B', 1, 2]], { cores: 2 })],
    quiz: [
      q('Core busy times are 12 and 4 units. What is the load imbalance?', ['4', '8', '16'], 1, 'Imbalance is the highest minus the lowest: 12 − 4.'),
      q('What is the aim of load balancing?', ['To run one core as much as possible', 'To avoid overloading some cores while others sit idle', 'To remove the ready queue'], 1, 'Work should be spread across the cores.'),
    ],
  },
}
