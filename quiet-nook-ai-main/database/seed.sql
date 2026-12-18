PRAGMA foreign_keys = ON;

-- 1. Core AI Agents (Managed Autonomy: safe defaults, no unapproved execution)
INSERT OR IGNORE INTO agents (id, name, role, status, enabled, model_provider, model_name, system_instructions, monthly_target)
VALUES
  ('agent_strategist', 'Nook Strategist', 'Content & Campaign Planner', 'idle', 1, 'unconfigured', 'unconfigured', 'Plan Instagram Reels and seasonal campaigns for Quiet Nook Goods candles and DIY craft kits. Never publish or spend without owner approval.', 30),
  ('agent_creator', 'Nook Creator', 'Copywriter & Ad Scripter', 'idle', 1, 'unconfigured', 'unconfigured', 'Draft short-form video scripts, captions, and hashtags for Quiet Nook Goods products using warm, minimal brand voice.', 40),
  ('agent_sentry', 'Nook Sentry', 'Brand Safety & Approval Gate', 'idle', 1, 'unconfigured', 'unconfigured', 'Review every draft content item for pricing accuracy, brand tone, and policy compliance before owner approval.', 40);

-- 2. Initial Tasks (Quiet Nook Goods Catalog)
INSERT OR IGNORE INTO tasks (id, title, content_type, product_name, owner_agent_id, assigned_by, status, priority, scheduled_for, notes)
VALUES
  ('task_001', 'Launch Reel for Glass Lantern Candle', 'reel', 'Glass Lantern Candle (170 INR)', 'agent_creator', 'owner', 'waiting', 'high', '2026-12-20', 'Highlight warm evening glow and giftable lantern design.'),
  ('task_002', 'Feature Ribbed Pillar Candle flat-lay', 'post', 'Ribbed Pillar Candle (170 INR)', 'agent_creator', 'owner', 'waiting', 'normal', '2026-12-21', 'Minimal aesthetic shot for Instagram grid.'),
  ('task_003', 'Promote Small Candle Combo value pack', 'reel', 'Small Candle Combo (99 INR)', 'agent_creator', 'owner', 'waiting', 'high', '2026-12-22', 'Emphasize 2 combos of 2 (4 candles total) for 99 INR.'),
  ('task_004', 'Carousel for Lavender & Pink Jar Candles', 'carousel', 'Lavender & Pink Jar Candles (200 INR)', 'agent_strategist', 'owner', 'waiting', 'normal', '2026-12-23', 'Compare calming lavender vs floral pink scents.'),
  ('task_005', 'DIY Weekend Highlight: Soy Wax Candle Kit', 'reel', 'DIY Soy Wax Candle Making Kit', 'agent_creator', 'owner', 'waiting', 'normal', '2026-12-24', 'Show step-by-step home crafting appeal.');

-- 3. Sample Content Item (Pending Review & Pending Owner Approval)
INSERT OR IGNORE INTO content_items (id, task_id, title, content_type, product_name, creator_agent_id, sentry_status, owner_approval_status, caption, hashtags, campaign, duration_seconds, aspect_ratio, is_demo)
VALUES
  ('cnt_001', 'task_003', '4 Candles for 99 INR — Small Candle Combo', 'reel', 'Small Candle Combo (99 INR)', 'agent_creator', 'pending_review', 'pending', 'Cozy corners do not have to be expensive. Grab our Small Candle Combo (4 candles total) for just 99 INR at Quiet Nook Goods.', '#QuietNookGoods #CandleCombo #CozyHomeIndia #HomeDecor', 'December Launch', 15, '9:16', 1);

-- 4. Matching Owner Approval Gate Record
INSERT OR IGNORE INTO approvals (id, content_id, decision, owner_notes)
VALUES
  ('apr_001', 'cnt_001', 'pending', 'Awaiting owner sign-off under Managed Autonomy.');

-- 5. Initial Audit Log Entry
INSERT OR IGNORE INTO agent_logs (agent_id, level, message, task_id, is_demo)
VALUES
  ('agent_sentry', 'info', 'Seeded initial Quiet Nook Goods catalog tasks and approval gate.', 'task_003', 1);
