const STORAGE_KEY = 'quiet_nook_ai_phase1_state_v1';

const INITIAL_STATE = {
  isDemoData: true,
  backendConnected: false,
  operatingMode: 'Managed Autonomy',
  monthlyTargets: { reels: 23, posts: 20, total: 43 },
  agents: {
    nova: {
      id: 'nova', name: 'NOVA', role: 'Creative Director',
      status: 'Standby (Demo)', enabled: true, provider: 'Configurable (Server)', model: 'Not connected',
      currentTask: 'Awaiting Phase 2 backend to schedule weekly plan', lastActivity: 'Sample init',
      completed: 4, errors: 0,
      instructions: 'Coordinate monthly/weekly strategy, assign PIXEL and MUSE, review PULSE insights, and compile monthly reports.',
      logs: ['[DEMO] Initialized NOVA in Managed Autonomy mode. Autonomous execution disabled until Phase 2.']
    },
    pixel: {
      id: 'pixel', name: 'PIXEL', role: 'AI Video Producer',
      status: 'Quota Unverified', enabled: true, provider: 'Configurable (Server)', model: 'Not connected',
      currentTask: '0 / 23 Reels rendered (no API connected)', lastActivity: 'Reported limitation',
      completed: 2, errors: 1,
      instructions: 'Produce 9:16 ~15s Reels showcasing real Quiet Nook Goods items. Never fabricate completed video files.',
      logs: ['[DEMO-WARN] No eligible free video-generation API configured. Honest shortfall reported.']
    },
    muse: {
      id: 'muse', name: 'MUSE', role: 'Graphic Designer',
      status: 'Standby (Demo)', enabled: true, provider: 'Configurable (Server)', model: 'Not connected',
      currentTask: 'Drafting Linen Throw carousel preview', lastActivity: 'Sample draft queued',
      completed: 5, errors: 0,
      instructions: 'Create static posts and carousels matching Quiet Nook Goods warm cream, forest green, and sage aesthetic.',
      logs: ['[DEMO] Prepared 2 sample static/carousel drafts for SENTRY inspection.']
    },
    sentry: {
      id: 'sentry', name: 'SENTRY', role: 'Quality Controller',
      status: 'Standby (Demo)', enabled: true, provider: 'Configurable (Server)', model: 'Not connected',
      currentTask: 'Inspecting 2 sample drafts', lastActivity: 'QA checklist active',
      completed: 6, errors: 0,
      instructions: 'Independently check spelling, product accuracy, ratios, watermarks, and file integrity. Approval is not publish permission.',
      logs: ['[DEMO] Enforced rule: SENTRY approval never triggers automatic publishing.']
    },
    orbit: {
      id: 'orbit', name: 'ORBIT', role: 'Publishing Manager',
      status: 'Locked (Approval Req.)', enabled: true, provider: 'Metricool (Pending API)', model: 'Not connected',
      currentTask: '0 items cleared for publishing', lastActivity: 'Publishing gate locked',
      completed: 0, errors: 0,
      instructions: 'Prepare captions, hashtags, and Metricool schedules for Brand ID 9022092. Never publish without explicit owner approval.',
      logs: ['[AUDIT] Publishing lock active. Owner approval required for every post.']
    },
    pulse: {
      id: 'pulse', name: 'PULSE', role: 'Analytics Manager',
      status: 'Awaiting Auth', enabled: true, provider: 'Metricool / IG / YT', model: 'Not connected',
      currentTask: 'No authorized analytics feed connected', lastActivity: 'Zero fabricated metrics',
      completed: 1, errors: 0,
      instructions: 'Retrieve authorized Instagram (quietnookgoods) and YouTube (UCl0qAbKNKuNqEcYtaRP30aA) metrics. Never invent numbers.',
      logs: ['[DEMO] Analytics feed unauthenticated; displaying null/placeholder telemetry only.']
    }
  },
  tasks: [
    { id: 'TSK-101', title: 'Draft Week 1 slow-living campaign brief', type: 'strategy', product: 'Ceramic Pour-Over Set', owner: 'nova', status: 'approved', notes: 'Sample brief' },
    { id: 'TSK-102', title: 'Render 9:16 morning tea Reel (15s)', type: 'reel', product: 'Stoneware Mug Pair', owner: 'pixel', status: 'failed', notes: 'No video API key configured in Phase 1' },
    { id: 'TSK-103', title: 'Design Sage Linen Throw carousel', type: 'carousel', product: 'Organic Linen Throw', owner: 'muse', status: 'awaiting_owner_approval', notes: 'SENTRY passed sample checks' },
    { id: 'TSK-104', title: 'Verify product accuracy on Candle static post', type: 'static_post', product: 'Cedar & Moss Candle', owner: 'sentry', status: 'under_review', notes: 'Pending file inspection' },
    { id: 'TSK-105', title: 'Prepare Metricool draft queue (Brand 9022092)', type: 'schedule', product: 'All Featured', owner: 'orbit', status: 'waiting', notes: 'Blocked until owner approval' },
    { id: 'TSK-106', title: 'Check IG & YT OAuth/API scopes', type: 'analytics', product: 'Account Wide', owner: 'pulse', status: 'assigned', notes: 'Awaiting backend secrets' }
  ],
  library: [
    { id: 'CNT-01', title: 'Organic Linen Throw — Carousel Draft', type: 'carousel', product: 'Organic Linen Throw', creator: 'muse', sentry: 'Approved by SENTRY', approval: 'pending', status: 'draft', campaign: 'Week 1 Slow Living', caption: 'Quiet mornings wrapped in breathable sage linen.', hashtags: '#QuietNookGoods #SlowLiving #LinenHome', isDemo: true },
    { id: 'CNT-02', title: 'Cedar & Moss Candle — Promo Tile', type: 'static_post', product: 'Cedar & Moss Candle', creator: 'muse', sentry: 'Pending review', approval: 'pending', status: 'draft', campaign: 'Evening Wind-Down', caption: 'Grounded forest notes for unhurried evenings.', hashtags: '#QuietNookGoods #MinimalHome', isDemo: true },
    { id: 'CNT-03', title: 'Stoneware Mug Reel (No Video File)', type: 'video_reel', product: 'Stoneware Mug Pair', creator: 'pixel', sentry: 'Needs correction', approval: 'pending', status: 'draft', campaign: 'Week 1 Reels', caption: 'Awaiting real video generator output.', hashtags: '#QuietNookGoods', isDemo: true }
  ],
  calendar: [
    { date: '2026-12-21 (Mon)', item: 'Linen Throw Carousel (Draft)', owner: 'orbit', approval: 'Needs Owner Approval' },
    { date: '2026-12-23 (Wed)', item: 'Reel Slot #1 — Blocked (No Video API)', owner: 'pixel', approval: 'Blocked / Shortfall' },
    { date: '2026-12-25 (Fri)', item: 'Cedar Candle Static Post (QA)', owner: 'sentry', approval: 'Needs Owner Approval' }
  ],
  auditLog: [
    '[AUDIT] Managed Autonomy enforced: auto-publishing is disabled.',
    '[AUDIT] Existing Cloudflare sites (quiet-nook-goods, quiet-nook-ad-generator) are untouched.'
  ]
};

window.QuietNookState = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(INITIAL_STATE);
      return { ...structuredClone(INITIAL_STATE), ...JSON.parse(raw) };
    } catch {
      return structuredClone(INITIAL_STATE);
    }
  },
  save(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  },
  reset() {
    localStorage.removeItem(STORAGE_KEY);
    return structuredClone(INITIAL_STATE);
  }
};

window.showToast = function(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
};

window.QUIET_NOOK_API_BASE = 'https://quiet-nook-ai-worker.quietnook-ai.workers.dev';

window.QuietNookAPI = {
  async health() {
    const res = await fetch(`${window.QUIET_NOOK_API_BASE}/api/health`);
    return res.json();
  },
  async getAgents() {
    const res = await fetch(`${window.QUIET_NOOK_API_BASE}/api/agents`);
    return res.json();
  },
  async getTasks() {
    const res = await fetch(`${window.QUIET_NOOK_API_BASE}/api/tasks`);
    return res.json();
  },
  async getContent() {
    const res = await fetch(`${window.QUIET_NOOK_API_BASE}/api/content`);
    return res.json();
  },
  async getApprovals() {
    const res = await fetch(`${window.QUIET_NOOK_API_BASE}/api/approvals`);
    return res.json();
  },
  async submitApproval({ id, content_id, decision, owner_notes = '' }) {
    const res = await fetch(`${window.QUIET_NOOK_API_BASE}/api/approvals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, content_id, decision, owner_notes }),
    });
    return res.json();
  },
  async getLogs() {
    const res = await fetch(`${window.QUIET_NOOK_API_BASE}/api/logs`);
    return res.json();
  },
};

window.QuietNookAPI.hydrateState = async function(state) {
  try {
    const [agentsRes, tasksRes, logsRes] = await Promise.all([
      this.getAgents(),
      this.getTasks(),
      this.getLogs(),
    ]);

    if (agentsRes && Array.isArray(agentsRes.agents)) {
      agentsRes.agents.forEach(a => {
        const key = (a.id || '').replace(/^agent_/, '').toLowerCase();
        if (state.agents[key]) {
          state.agents[key].status = a.status || state.agents[key].status;
          if (a.role) state.agents[key].role = a.role;
          if (a.name) state.agents[key].name = a.name;
        }
      });
    }

    if (tasksRes && Array.isArray(tasksRes.tasks)) {
      state.tasks = tasksRes.tasks.map(t => ({
        id: t.id,
        title: t.title,
        type: t.content_type || 'task',
        product: t.product_name || 'Quiet Nook Goods',
        owner: (t.owner_agent_id || 'nova').replace(/^agent_/, '').toLowerCase(),
        status: t.status || 'waiting',
        notes: t.notes || (t.scheduled_for ? `Scheduled: ${t.scheduled_for}` : ''),
      }));
    }

    if (logsRes && Array.isArray(logsRes.logs)) {
      state.auditLog = logsRes.logs.slice(0, 15).map(l =>
        `[${(l.level || 'INFO').toUpperCase()}] ${l.message} (${l.created_at || ''})`
      );
    }

    state.backendConnected = true;
    state.isDemoData = false;
    window.QuietNookState.save(state);
    return true;
  } catch (err) {
    console.warn('QuietNookAPI hydrateState failed:', err);
    return false;
  }
};

window.addEventListener('DOMContentLoaded', async () => {
  if (!window.QuietNookState || !window.QuietNookAPI?.hydrateState) return;
  const state = window.QuietNookState.load();
  const ok = await window.QuietNookAPI.hydrateState(state);
  if (ok) {
    if (window.renderAgents) {
      window.renderAgents(state, (id) => {
        if (window.renderAgentWorkspace) {
          window.renderAgentWorkspace(state, id, () => window.QuietNookState.save(state));
        }
      });
    }
    if (window.renderTasks) {
      window.renderTasks(state, () => window.QuietNookState.save(state));
    }
    if (window.showToast) {
      window.showToast('Synced live data from Cloudflare D1');
    }
  }
});
window.QuietNookAPI = window.QuietNookAPI || {
  baseUrl: 'https://quiet-nook-ai-worker.quietnook-ai.workers.dev',
};

window.QuietNookAPI.createTask = async function(payload) {
  const res = await fetch(`${window.QUIET_NOOK_API_BASE}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`createTask failed: ${res.status}`);
  return res.json();
};

window.QuietNookAPI.updateTaskStatus = async function(taskId, status) {
  const res = await fetch(`${window.QUIET_NOOK_API_BASE}/api/tasks/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  if (!res.ok) throw new Error(`updateTaskStatus failed: ${res.status}`);
  return res.json();
};