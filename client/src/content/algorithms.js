export const ALGORITHM_INFO = [
  {
    id: 'fcfs', name: 'First Come First Serve', short: 'FCFS', preemption: 'Non-preemptive',
    idea: 'Processes get a core in the order they arrive.',
    steps: ['Arriving processes join the back of the ready queue.', 'A free core takes the process at the front.', 'The process keeps the core until it finishes.'],
    strengths: ['Simple and predictable', 'Very few context switches', 'Every process eventually runs'],
    weaknesses: ['A long job can delay the short ones behind it', 'Poor response time for late arrivals'],
    options: {},
  },
  {
    id: 'sjf', name: 'Shortest Job First', short: 'SJF', preemption: 'Non-preemptive',
    idea: 'A free core takes the waiting process with the smallest burst time.',
    steps: ['Compare the burst times of all ready processes.', 'Dispatch the shortest; break ties by arrival, then PID.', 'Let it run to completion.'],
    strengths: ['Often lowers average waiting time', 'Short jobs finish quickly'],
    weaknesses: ['Needs burst estimates in advance', 'Long jobs can starve'],
    options: {},
  },
  {
    id: 'rr', name: 'Round Robin', short: 'RR', preemption: 'Preemptive',
    idea: 'Every process gets a short turn, called the quantum, in rotation.',
    steps: ['A free core takes the process at the front of the queue.', 'It runs for at most one quantum.', 'If unfinished and others are waiting, it goes to the back of the queue.'],
    strengths: ['Fair, regular turns', 'Good response time with a small quantum'],
    weaknesses: ['A small quantum adds many context switches', 'A large quantum behaves like FCFS'],
    options: { quantum: 2 },
  },
  {
    id: 'priority', name: 'Priority Scheduling', short: 'Priority', preemption: 'Either mode',
    idea: 'The most important waiting process runs next.',
    steps: ['Each process carries a priority number.', 'A free core takes the highest priority.', 'In preemptive mode a more important arrival interrupts a running process.', 'Aging raises the priority of processes that wait long.'],
    strengths: ['Important work runs first', 'Flexible to different needs'],
    weaknesses: ['Low-priority work can starve without aging', 'Choosing good priorities is hard'],
    options: { preemptive: true },
  },
]
