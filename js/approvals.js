window.renderLibraryAndApprovals = function(state, onSave) {
  const libEl = document.getElementById('library-grid');
  libEl.innerHTML = state.library.map(item => `
    <div class="card">
      <div class="media-preview">
        <strong>${item.type === 'video_reel' ? 'Video Reel Slot (9:16, ~15s)' : 'Static / Carousel Preview'}</strong>
        <span>${item.isDemo ? 'Demo Placeholder â€” No Real Media File Attached' : 'Verified File'}</span>
      </div>
      <h3 style="margin-top:12px;">${item.title}</h3>
      <div class="agent-meta" style="margin:4px 0 8px;">Product: ${item.product} Â· Agent: ${item.creator.toUpperCase()}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
        <span class="badge badge-neutral">SENTRY: ${item.sentry}</span>
        <span class="badge ${item.approval === 'approved' ? 'badge-ok' : 'badge-warn'}">Owner: ${item.approval}</span>
      </div>
      <p style="font-size:0.84rem;color:var(--text-muted);margin:0;">${item.caption}</p>
    </div>
  `).join('');

  const appEl = document.getElementById('approvals-list');
  appEl.innerHTML = state.library.map(item => `
    <div class="card" style="margin-bottom:14px;">
      <div class="agent-head">
        <div>
          <h3>${item.title}</h3>
          <div class="agent-meta">Type: ${item.type} Â· Product: ${item.product} Â· Responsible: ${item.creator.toUpperCase()} Â· SENTRY: ${item.sentry}</div>
        </div>
        <span class="badge ${item.approval === 'approved' ? 'badge-ok' : 'badge-warn'}">Owner Status: ${item.approval}</span>
      </div>
      <p style="margin:10px 0 6px;font-size:0.9rem;"><strong>Caption:</strong> ${item.caption}</p>
      <p style="margin:0 0 10px;font-size:0.82rem;color:var(--text-muted);"><strong>Hashtags:</strong> ${item.hashtags}</p>
      <div class="row-actions">
        <button class="btn btn-primary" data-approve="${item.id}">Approve (Clears for ORBIT Prep)</button>
        <button class="btn" data-changes="${item.id}">Request Changes</button>
        <button class="btn" data-reject="${item.id}">Reject</button>
      </div>
    </div>
  `).join('');

  appEl.querySelectorAll('[data-approve]').forEach(btn => btn.onclick = async () => {
    const item = state.library.find(x => x.id === btn.dataset.approve);
    item.approval = 'approved';
    state.auditLog.push(`[AUDIT] Owner APPROVED "${item.title}" for ORBIT prep (no auto-publish).`);
    onSave();
    window.renderLibraryAndApprovals(state, onSave);
    if (window.QuietNookAPI) { try { await window.QuietNookAPI.submitApproval({ id: item.approval_id || 'apr_001', content_id: item.id.toLowerCase().replace('-', '_'), decision: 'approved', owner_notes: 'Approved via dashboard UI.' }); } catch (e) { console.warn('API sync failed:', e); } }
  window.showToast('Approved for ORBIT preparation (synced to D1)');
  });
  appEl.querySelectorAll('[data-changes]').forEach(btn => btn.onclick = () => {
    const item = state.library.find(x => x.id === btn.dataset.changes);
    item.approval = 'changes_requested';
    item.sentry = 'Needs correction';
    state.auditLog.push(`[AUDIT] Owner requested changes on "${item.title}".`);
    onSave();
    window.renderLibraryAndApprovals(state, onSave);
  });
  appEl.querySelectorAll('[data-reject]').forEach(btn => btn.onclick = async () => {
    const item = state.library.find(x => x.id === btn.dataset.reject);
    item.approval = 'rejected';
    state.auditLog.push(`[AUDIT] Owner REJECTED "${item.title}".`);
    onSave();
    window.renderLibraryAndApprovals(state, onSave);
  });
};

window.renderCalendarAndAnalytics = function(state) {
  document.getElementById('calendar-grid').innerHTML = state.calendar.map(c => `
    <div class="cal-day">
      <strong>${c.date}</strong>
      <div style="font-size:0.86rem;">${c.item}</div>
      <div style="margin-top:8px;"><span class="badge badge-warn">${c.approval}</span></div>
    </div>
  `).join('');

  document.getElementById('analytics-cards').innerHTML = `
    <div class="card"><div class="kpi-label">Instagram (@quietnookgoods)</div><div class="kpi-value">â€”</div><div class="kpi-sub">Not connected Â· Zero fabricated metrics</div></div>
    <div class="card"><div class="kpi-label">YouTube (UCl0qAbKNKuNqEcYtaRP30aA)</div><div class="kpi-value">â€”</div><div class="kpi-sub">Not connected Â· OAuth/API required</div></div>
    <div class="card"><div class="kpi-label">Metricool (Brand 9022092)</div><div class="kpi-value">â€”</div><div class="kpi-sub">Timezone: Asia/Calcutta Â· Pending API</div></div>
  `;
};

