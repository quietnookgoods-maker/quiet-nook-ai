window.renderAgents = function(state, openWorkspaceCb) {
  const ids = ['nova', 'pixel', 'muse', 'sentry', 'orbit', 'pulse'];
  const html = ids.map(id => {
    const a = state.agents[id];
    const errBadge = a.errors > 0 ? `<span class="badge badge-err">${a.errors} error</span>` : `<span class="badge badge-ok">0 errors</span>`;
    return `
      <div class="card agent-card" data-agent="${id}">
        <div class="agent-head">
          <div>
            <h3>${a.name}</h3>
            <div class="agent-meta">${a.role}</div>
          </div>
          <span class="badge badge-neutral">${a.status}</span>
        </div>
        <div style="font-size:0.86rem;"><strong>Current:</strong> ${a.currentTask}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.8rem;color:var(--text-muted);">
          <span>Completed (demo): ${a.completed}</span>
          ${errBadge}
        </div>
      </div>
    `;
  }).join('');
  document.getElementById('agents-grid').innerHTML = html;
  document.getElementById('overview-agents-grid').innerHTML = html;

  document.querySelectorAll('.agent-card').forEach(card => {
    card.addEventListener('click', () => openWorkspaceCb(card.dataset.agent));
  });
};

window.renderAgentWorkspace = function(state, agentId, onSave) {
  const a = state.agents[agentId];
  if (!a) return;
  const tasks = state.tasks.filter(t => t.owner === agentId);
  const el = document.getElementById('agent-workspace-content');
  el.innerHTML = `
    <div class="card">
      <div class="agent-head">
        <div>
          <h2>${a.name} — ${a.role}</h2>
          <div class="agent-meta">Independent workspace · Backend execution: Not connected (Phase 1)</div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:0.86rem;">
          <input type="checkbox" id="ws-enabled" ${a.enabled ? 'checked' : ''}> Enabled
        </label>
      </div>
      <div class="grid-2" style="margin-top:14px;">
        <div>
          <label class="kpi-label">Direct Command (Queues Local Demo Task)</label>
          <input id="ws-cmd" class="field" placeholder="e.g. Draft 3 slow-living hook ideas..." style="margin-top:6px;">
          <div class="row-actions">
            <button class="btn btn-primary" id="ws-send-cmd">Queue Local Command</button>
          </div>
        </div>
        <div>
          <label class="kpi-label">Model Configuration (Per-Agent)</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;">
            <input id="ws-provider" class="field" value="${a.provider}" placeholder="Provider">
            <input id="ws-model" class="field" value="${a.model}" placeholder="Model">
          </div>
          <div class="row-actions">
            <button class="btn btn-sage" id="ws-save-cfg">Save Config</button>
          </div>
        </div>
      </div>
      <div style="margin-top:14px;">
        <label class="kpi-label">System Instructions</label>
        <textarea id="ws-instructions" rows="3" style="margin-top:6px;">${a.instructions}</textarea>
      </div>
    </div>
    <div class="grid-2" style="margin-top:16px;">
      <div class="card">
        <h3>Agent Tasks (${tasks.length})</h3>
        <ul style="padding-left:18px;margin:10px 0 0;font-size:0.88rem;">
          ${tasks.map(t => `<li><strong>${t.id}</strong>: ${t.title} <span class="badge badge-neutral">${t.status}</span></li>`).join('') || '<li>No tasks assigned.</li>'}
        </ul>
      </div>
      <div class="card">
        <h3>Activity & Error Log</h3>
        <div style="margin-top:8px;font-size:0.84rem;">
          ${a.logs.slice().reverse().map(l => `<div style="padding:5px 0;border-bottom:1px solid var(--border);">${l}</div>`).join('')}
        </div>
      </div>
    </div>
  `;

document.getElementById('ws-send-cmd').onclick = () => {
  const cmd = document.getElementById('ws-cmd').value.trim();
  if (!cmd) return;
  const id = 'TSK-' + Math.floor(200 + Math.random() * 799);
  const newTask = {
    id,
    title: cmd,
    type: 'direct_command',
    product: 'Quiet Nook Goods',
    owner: agentId,
    status: 'waiting',
    notes: 'Sent from Agent Workspace'
  };
  state.tasks.unshift(newTask);
  a.logs.push(`[DIRECT] Owner queued: "${cmd}"`);
  state.auditLog.push(`[AUDIT] Direct command queued for ${a.name}: "${cmd}"`);
  onSave();
  window.renderAgentWorkspace(state, agentId, onSave);
  window.showToast(`Command queued for ${a.name}`);

  if (window.QuietNookAPI?.createTask) {
    window.QuietNookAPI.createTask(newTask)
      .then(() => {
        if (window.showToast) window.showToast(`Saved ${id} to Cloudflare D1`);
      })
      .catch((err) => {
        console.error(err);
        if (window.showToast) window.showToast(`D1 sync failed for ${id}`);
      });
  }
};
  };

 const saveCfgBtn = document.getElementById('ws-save-cfg');
if (saveCfgBtn) {
  saveCfgBtn.onclick = () => {
    a.enabled = document.getElementById('ws-enabled').checked;
    a.provider = document.getElementById('ws-provider').value.trim() || 'Configurable (Server)';
    a.model = document.getElementById('ws-model').value.trim() || 'Not connected';
    a.instructions = document.getElementById('ws-instructions').value.trim();
    a.logs.push(`[CONFIG] Updated local model config (${a.provider} / ${a.model}).`);
    onSave();
    window.showToast(`Saved ${a.name} configuration locally`);
  };
}
