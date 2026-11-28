CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  name TEXT NOT NULL,
  score INTEGER NOT NULL,
  marks TEXT NOT NULL,
  client TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(day, client)
);
CREATE INDEX IF NOT EXISTS idx_scores_day ON scores(day, score DESC, created_at);

CREATE TABLE IF NOT EXISTS tower (
  week INTEGER NOT NULL,
  client TEXT NOT NULL,
  name TEXT NOT NULL,
  floors INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (week, client)
);
