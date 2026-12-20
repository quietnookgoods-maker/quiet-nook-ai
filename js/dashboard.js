const DASHBOARD_WORKER_BASE = 'https://quiet-nook-ai-worker.quietnook-ai.workers.dev';

function escapeDashboardHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

window.renderDashboard = function(state) {
  const completedReels = state.agents.pixel.completed;
  const completedPosts = state.agents.muse.completed;
  const pendingTasks = state.tasks.filter(t => !['published', 'failed'].includes(t.status)).length;
  const failedTasks = state.tasks.filter(t => t.status === 'failed').length;
  const awaitingApproval = state.library.filter(c => c.approval === 'pending' && c.sentry === 'Approved by SENTRY').length;

  const kpis = [
    { label: 'Monthly Target', value: `${completedReels + completedPosts} / 43`, sub: `Demo progress · Reels ${completedReels}/23 · Posts ${completedPosts}/20` },
    { label: 'Pending Tasks', value: pendingTasks, sub: 'Shared task queue' },
    { label: 'Failed / Shortfall', value: failedTasks, sub: 'Honest blocker reporting' },
    { label: 'Awaiting Approval', value: awaitingApproval, sub: 'Owner gate active' }
  ];

  const kpiEl = document.getElementById('kpi-grid');
  if (kpiEl) {
    kpiEl.innerHTML = kpis.map(k => `
      <div class="card">
        <div class="kpi-label">${escapeDashboardHtml(k.label)}</div>
        <div class="kpi-value">${escapeDashboardHtml(k.value)}</div>
        <div class="kpi-sub">${escapeDashboardHtml(k.sub)}</div>
      </div>
    `).join('');
  }

  const logEl = document.getElementById('audit-log-list');
  if (!logEl) return;

  const localLines = (state.auditLog || []).slice().reverse().slice(0, 8);
  logEl.innerHTML = localLines
    .map(line => `<div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:0.84rem;">${escapeDashboardHtml(line)}</div>`)
    .join('');

  fetch(`${DASHBOARD_WORKER_BASE}/api/logs`)
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      const remoteLogs = Array.isArray(data?.logs) ? data.logs : [];
      if (!remoteLogs.length) return;
      const formatted = remoteLogs.slice(0, 8).map(row => {
        const level = String(row.level || 'info').toUpperCase();
        const agent = row.agent_id ? `${row.agent_id}: ` : '';
        const stamp = row.created_at ? ` (${row.created_at})` : '';
        return `[${level}] ${agent}${row.message || ''}${stamp}`;
      });
      const merged = [...formatted, ...localLines].slice(0, 8);
      logEl.innerHTML = merged
        .map(line => `<div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:0.84rem;">${escapeDashboardHtml(line)}</div>`)
        .join('');
    })
    .catch(() => {});
};
