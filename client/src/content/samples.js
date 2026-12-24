const rows = (list) => list.map(([pid, arrival, burst, priority]) => ({ pid, arrival, burst, priority }))

export const SAMPLES = [
  { id: 'starter', name: 'Starter', note: 'Four processes, the textbook example.', processes: rows([['P1', 0, 5, 2], ['P2', 1, 3, 1], ['P3', 2, 8, 3], ['P4', 3, 2, 2]]) },
  { id: 'convoy', name: 'Convoy effect', note: 'A long job arrives first and short ones queue behind it.', processes: rows([['P1', 0, 20, 2], ['P2', 1, 2, 2], ['P3', 1, 2, 2], ['P4', 2, 3, 2], ['P5', 2, 1, 2]]) },
  { id: 'starve', name: 'Starvation', note: 'A low-priority job keeps losing to newcomers. Try aging.', processes: rows([['LOW', 0, 4, 9], ['H1', 0, 4, 1], ['H2', 0, 4, 1], ['H3', 3, 4, 1], ['H4', 6, 4, 1], ['H5', 9, 4, 1]]) },
  { id: 'gaps', name: 'Idle gaps', note: 'Work arrives in bursts, leaving cores idle.', processes: rows([['P1', 0, 3, 1], ['P2', 8, 4, 2], ['P3', 9, 2, 1], ['P4', 18, 5, 3]]) },
]
