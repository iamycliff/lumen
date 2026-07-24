-- Lumen schema (SQLite-compatible; MySQL works with minor type tweaks via migrate)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  avatar_url TEXT NOT NULL DEFAULT '/clifford-avatar.png',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  streak INTEGER NOT NULL DEFAULT 0,
  avatar_url TEXT NOT NULL DEFAULT '/clifford-avatar.png',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sphere TEXT NOT NULL,
  year INTEGER NOT NULL,
  status TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  objective TEXT NOT NULL DEFAULT '',
  target TEXT NOT NULL DEFAULT '',
  expected_outcome TEXT NOT NULL DEFAULT '',
  metric TEXT NOT NULL DEFAULT '',
  metric_current REAL NOT NULL DEFAULT 0,
  metric_target REAL NOT NULL DEFAULT 0,
  metric_unit TEXT NOT NULL DEFAULT '',
  progress REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS objectives (
  id TEXT PRIMARY KEY,
  horizon TEXT NOT NULL,
  goal_id TEXT NULL,
  title TEXT NOT NULL,
  objective TEXT NOT NULL DEFAULT '',
  target TEXT NOT NULL DEFAULT '',
  expected_outcome TEXT NOT NULL DEFAULT '',
  measurable_result TEXT NOT NULL DEFAULT '',
  sphere TEXT NOT NULL,
  status TEXT NOT NULL,
  progress REAL NOT NULL DEFAULT 0,
  period_label TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS milestones (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  due_date TEXT NOT NULL,
  status TEXT NOT NULL,
  progress REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  milestone_id TEXT NULL,
  goal_id TEXT NOT NULL,
  objective_id TEXT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  objective TEXT NOT NULL DEFAULT '',
  target TEXT NOT NULL DEFAULT '',
  expected_outcome TEXT NOT NULL DEFAULT '',
  measurable_result TEXT NOT NULL DEFAULT '',
  due_date TEXT NOT NULL,
  status TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium',
  completed_at TEXT NULL,
  estimated_minutes INTEGER NOT NULL DEFAULT 30,
  created_at TEXT NOT NULL,
  repeat TEXT NOT NULL DEFAULT 'none',
  repeat_until TEXT NULL
);

CREATE TABLE IF NOT EXISTS daily_actions (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  goal_id TEXT NOT NULL,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL,
  completed_at TEXT NULL,
  notes TEXT NULL,
  sphere TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS insights (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  action_label TEXT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS advisor_messages (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS progress_series (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  month TEXT NOT NULL,
  completed INTEGER NOT NULL,
  planned INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
