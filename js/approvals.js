const WORKER_API_BASE = 'https://quiet-nook-ai-worker.quietnook-ai.workers.dev';

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function submitApprovalDecision({ id, contentId, decision, ownerNotes = '' }) {
  const allowed = ['approved', 'rejected', 'changes_requested'];
  if (!id || !contentId || !allowed.includes(decision)) {
    throw new Error("Provide id, contentId, and decision ('approved', 'rejected', or 'changes_requested').");
  }
  const res = await fetch(`${WORKER_API_BASE}/api/approvals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id,
      content_id: contentId,
      decision,
      owner_notes: ownerNotes,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Approval request failed (${res.status})`);
  }
  return data;
}

window.renderLibraryAndApprovals = function(state, onSave, refreshAll) {
  const libEl = document.getElementById('library-grid');
  if (libEl) {
    libEl.innerHTML = (state.library || []).map(item => `
      <div class="card" style="margin-bottom:12px;">
        <div class="media-preview">
          <strong>${escapeHtml(item.type || 'draft')}</strong>
          <span>${escapeHtml(item.mediaUrl || 'No Real Media File Attached')}</span>
        </div>
        <h3 style="margin-top:12px;">${escapeHtml(item.title)}</h3>
        <p class="agent-meta">Product: ${escapeHtml(item.product || 'Quiet Nook Goods')} · Owner: <strong>${escapeHtml(item.approval || 'pending')}</strong></p>
        <p style="font-size:0.86rem;white-space:pre-line;">${escapeHtml(item.caption || '')}</p>
      </div>
    `).join('');
  }

  const appEl = document.getElementById('approvals-list');
  if (!appEl) return;

  const items = state.library || [];
  appEl.innerHTML = items.map(item => `
    <div class="card" style="margin-bottom:12px;">
      <h3>${escapeHtml(item.title)}</h3>
      <p class="agent-meta">
        ID: <code>${escapeHtml(item.id)}</code> · Type: ${escapeHtml(item.type || 'draft')} · Product: ${escapeHtml(item.product || 'Quiet Nook Goods')} · Owner Status: <strong>${escapeHtml(item.approval || 'pending')}</strong>
      </p>
      <p style="font-size:0.86rem;white-space:pre-line;">${escapeHtml(item.caption || '')}</p>
      <input
        class="field"
        type="text"
        placeholder="Optional owner notes..."
        data-approval-notes="${escapeHtml(item.id)}"
        value="${escapeHtml(item.ownerNotes || '')}"
      />
      <div class="row-actions">
        <button class="btn btn-primary" type="button" data-approve="${escapeHtml(item.id)}">Approve (Clears for ORBIT Prep)</button>
        <button class="btn btn-sage" type="button" data-changes="${escapeHtml(item.id)}">Request Changes</button>
        <button class="btn" type="button" data-reject="${escapeHtml(item.id)}">Reject</button>
      </div>
    </div>
  `).join('');

  const handleDecision = async (contentId, decision, defaultNote) => {
    const item = items.find(x => x.id === contentId);
    if (!item) return;
    const notes = appEl.querySelector(`[data-approval-notes="${CSS.escape(contentId)}"]`)?.value.trim() || defaultNote;
    const approvalId = item.approvalRecordId || `apr_${contentId}`;
    try {
      await submitApprovalDecision({ id: approvalId, contentId, decision, ownerNotes: notes });
      item.approval = decision;
      item.ownerNotes = notes;
      item.approvalRecordId = approvalId;
      state.auditLog = state.auditLog || [];
      state.auditLog.push(`[AUDIT] Owner marked ${contentId} as ${decision}.`);
      if (typeof onSave === 'function') onSave();
      if (typeof refreshAll === 'function') await refreshAll();
      window.renderLibraryAndApprovals(state, onSave, refreshAll);
      window.showToast?.(`Saved ${decision} for ${contentId}`);
    } catch (err) {
      window.showToast?.(err.message);
    }
  };

  appEl.querySelectorAll('[data-approve]').forEach(btn => {
    btn.onclick = () => handleDecision(btn.dataset.approve, 'approved', 'Approved for ORBIT prep');
  });
  appEl.querySelectorAll('[data-changes]').forEach(btn => {
    btn.onclick = () => handleDecision(btn.dataset.changes, 'changes_requested', 'Changes requested');
  });
  appEl.querySelectorAll('[data-reject]').forEach(btn => {
    btn.onclick = () => handleDecision(btn.dataset.reject, 'rejected', 'Rejected by owner');
  });
};

window.renderCalendarAndAnalytics = function(state) {
  const calEl = document.getElementById('calendar-grid');
  if (calEl) {
    calEl.innerHTML = (state.calendar || []).map(c => `
      <div class="cal-day">
        <strong>${escapeHtml(c.date)}</strong>
        <div>${escapeHtml(c.item)}</div>
        <span class="badge badge-neutral" style="margin-top:6px;">${escapeHtml(c.approval)}</span>
      </div>
    `).join('');
  }
  const anaEl = document.getElementById('analytics-cards');
  if (anaEl) {
    anaEl.innerHTML = `
      <div class="card"><div class="kpi-label">Instagram (@quietnookgoods)</div><div class="kpi-value">—</div><div class="kpi-sub">Not connected · Zero fabricated metrics</div></div>
      <div class="card"><div class="kpi-label">YouTube (UCl0qAbKNKuNqEcYtaRP30aA)</div><div class="kpi-value">—</div><div class="kpi-sub">OAuth/API required</div></div>
      <div class="card"><div class="kpi-label">Metricool (Brand 9022092)</div><div class="kpi-value">—</div><div class="kpi-sub">Timezone: Asia/Calcutta · Pending API</div></div>
    `;
  }
};
