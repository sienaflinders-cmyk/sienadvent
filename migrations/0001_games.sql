-- Game days (edited in Studio) and each friend's play (one row per friend per day).
CREATE TABLE games (
  day INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,                      -- e.g. 'word' (a five-letter word guess)
  answer TEXT NOT NULL,
  quote_best TEXT NOT NULL DEFAULT '',     -- won in 1-3 guesses
  quote_mid TEXT NOT NULL DEFAULT '',      -- won in 4-5 guesses
  quote_consolation TEXT NOT NULL DEFAULT '', -- won in 6, or didn't get it
  updated_at TEXT NOT NULL
);

CREATE TABLE plays (
  day INTEGER NOT NULL,
  six TEXT NOT NULL,                       -- the friend's invite code
  name TEXT NOT NULL,                      -- first name, for the leaderboard
  tester INTEGER NOT NULL DEFAULT 0,       -- Siena's own plays stay off the leaderboard
  guesses TEXT NOT NULL DEFAULT '[]',      -- JSON list of words
  status TEXT NOT NULL DEFAULT 'playing',  -- playing | won | lost
  started_at TEXT NOT NULL,
  finished_at TEXT,
  PRIMARY KEY (day, six)
);

CREATE INDEX plays_board ON plays (day, status, finished_at);
