-- Quiet Nook AI — Cloudflare D1 Schema (Phase 1 Scaffold)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'idle',
  enabled INTEGER NOT NULL DEFAULT 1,
  model_provider TEXT NOT NULL DEFAULT 'unconfigured',
  model_name TEXT NOT NULL DEFAULT 'unconfigured',
  system_instructions TEXT NOT NULL,
  monthly_target INTEGER,
  completed_count INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  last_activity_at TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content_type TEXT NOT NULL,
  product_name TEXT,
  owner_agent_id TEXT NOT NULL REFERENCES agents(id),
  assigned_by TEXT,
  status TEXT NOT NULL DEFAULT 'waiting',
  priority TEXT NOT NULL DEFAULT 'normal',
  scheduled_for TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS content_items (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id),
  title TEXT NOT NULL,
  content_type TEXT NOT NULL,
  product_name TEXT NOT NULL,
  creator_agent_id TEXT NOT NULL REFERENCES agents(id),
  sentry_status TEXT NOT NULL DEFAULT 'pending_review',
  sentry_notes TEXT,
  owner_approval_status TEXT NOT NULL DEFAULT 'pending',
  caption TEXT,
  hashtags TEXT,
  campaign TEXT,
  media_url TEXT,
  duration_seconds INTEGER,
  aspect_ratio TEXT,
  is_demo INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS approvals (
  id TEXT PRIMARY KEY,
  content_id TEXT NOT NULL REFERENCES content_items(id),
  decision TEXT NOT NULL DEFAULT 'pending',
  owner_notes TEXT,
  decided_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS agent_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id TEXT NOT NULL REFERENCES agents(id),
  level TEXT NOT NULL DEFAULT 'info',
  message TEXT NOT NULL,
  task_id TEXT,
  is_demo INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS analytics_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  brand_id TEXT,
  period_label TEXT NOT NULL,
  views INTEGER,
  reach INTEGER,
  engagement_rate REAL,
  likes INTEGER,
  comments INTEGER,
  shares INTEGER,
  is_verified INTEGER NOT NULL DEFAULT 0,
  recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```[cite: 7]

### 5. Repo Docs & Config
* `README.md`[cite: 3]
* `docs/architecture.md`[cite: 6]
* `docs/agents.md`[cite: 5]
* `docs/setup.md`[cite: 4]
* `.gitignore` and `config/example.env` (already in the zip; keep real API keys out of Git and configure them as Cloudflare Worker secrets in Phase 2)[cite: 1, 3, 4].
