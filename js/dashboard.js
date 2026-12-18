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
  document.getElementById('kpi-grid').innerHTML = kpis.map(k => `
    <div class="card">
      <div class="kpi-label">${k.label}</div>
      <div class="kpi-value">${k.value}</div>
      <div class="kpi-sub">${k.sub}</div>
    </div>
  `).join('');

  document.getElementById('audit-log-list').innerHTML = state.auditLog.slice().reverse().slice(0, 8)
    .map(line => `<div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:0.84rem;">${line}</div>`).join('');
};
