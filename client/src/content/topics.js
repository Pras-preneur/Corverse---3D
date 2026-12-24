export const TOPICS = [
  ['cpu', 'CPU and core', 'The CPU carries out program instructions. A core is an execution unit inside it that runs its own stream of instructions.', 'A quad-core CPU has four cores, so it can run four instruction streams at once.'],
  ['multicore', 'Multi-core processing', 'Several cores work at the same time, so several processes can make progress in the same instant.', 'With two cores, a browser can render a page while a file is being compressed.'],
  ['process', 'Process', 'A program in execution, with its own state and resources.', 'Opening the same editor twice can create two processes from one program.'],
  ['scheduling', 'Scheduling', 'The operating system’s method for choosing which ready process gets a core, and when.', 'When a core becomes free, the scheduler picks the next process from the ready queue.'],
  ['ready', 'Ready queue', 'The processes that can run now but are waiting for a core.', 'Six ready processes on four cores leaves two waiting in the queue.'],
  ['switch', 'Context switch', 'Saving one process’s state and loading another’s. It costs time that does no useful program work.', 'With a switch cost of 1 unit, moving a core from P1 to P2 delays P2 by 1 unit.'],
  ['preemption', 'Preemptive and non-preemptive', 'A preemptive scheduler can interrupt a running process. A non-preemptive one waits until it finishes or blocks.', 'Round Robin is preemptive; First Come First Serve is not.'],
  ['fcfs', 'First Come First Serve', 'Simple and predictable, but a long job can delay the short ones behind it.', 'A 20-unit job ahead of three 2-unit jobs makes all three wait.'],
  ['sjf', 'Shortest Job First', 'Favours short jobs and often lowers waiting time, but needs burst estimates and can starve long jobs.', 'Given bursts of 8 and 2, the 2-unit job runs first.'],
  ['rr', 'Round Robin', 'Gives everyone regular turns. A small quantum improves response but adds switching; a large one behaves like FCFS.', 'With quantum 2, a 5-unit job runs in turns of 2, 2 and 1.'],
  ['priority', 'Priority', 'Runs important work first. Low-priority work can starve, which aging prevents.', 'With aging, a process moves up one level for every few units it waits.'],
  ['balance', 'Load balancing', 'Spreading work so that some cores are not overloaded while others sit idle.', 'Busy times of 12 and 4 units give a load imbalance of 8.'],
].map(([id, title, text, example]) => ({ id, title, text, example }))

export const MODEL_NOTE = 'Real operating systems usually use per-core queues and more complex policies. This simulator is a teaching model with one global ready queue.'
