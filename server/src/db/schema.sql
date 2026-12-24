CREATE TABLE IF NOT EXISTS simulations (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  algorithm VARCHAR(16) NOT NULL,
  cores TINYINT UNSIGNED NOT NULL,
  quantum SMALLINT UNSIGNED NOT NULL,
  preemptive BOOLEAN NOT NULL,
  lower_is_higher BOOLEAN NOT NULL,
  aging_interval SMALLINT UNSIGNED NOT NULL,
  switch_overhead TINYINT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  INDEX (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS processes (
  simulation_id CHAR(36) NOT NULL,
  position SMALLINT UNSIGNED NOT NULL,
  pid VARCHAR(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  arrival SMALLINT UNSIGNED NOT NULL,
  burst SMALLINT UNSIGNED NOT NULL,
  priority SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (simulation_id, position),
  UNIQUE (simulation_id, pid),
  FOREIGN KEY (simulation_id) REFERENCES simulations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS results (
  simulation_id CHAR(36) NOT NULL PRIMARY KEY,
  average_waiting DOUBLE NOT NULL,
  average_turnaround DOUBLE NOT NULL,
  average_response DOUBLE NOT NULL,
  makespan INT UNSIGNED NOT NULL,
  utilization DOUBLE NOT NULL,
  context_switches INT UNSIGNED NOT NULL,
  load_imbalance INT UNSIGNED NOT NULL,
  FOREIGN KEY (simulation_id) REFERENCES simulations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS timeline_events (
  simulation_id CHAR(36) NOT NULL,
  seq INT UNSIGNED NOT NULL,
  time INT UNSIGNED NOT NULL,
  type VARCHAR(16) NOT NULL,
  pid VARCHAR(40) NULL,
  core TINYINT UNSIGNED NULL,
  message VARCHAR(500) NOT NULL,
  PRIMARY KEY (simulation_id, seq),
  FOREIGN KEY (simulation_id) REFERENCES simulations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
