const WORKER_API_BASE = 'https://quiet-nook-ai-worker.quietnook-ai.workers.dev';
const METRICOOL_BRAND_ID = '9022092';
const METRICOOL_TIMEZONE = 'Asia/Calcutta';

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function hasRealMedia(item) {
  return Boolean(item && !item.isDemo && typeof item.mediaUrl === 'string' && item.mediaUrl.trim().length > 0);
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

async function queueMetricoolDraft(item, { scheduledFor = '', channel = 'instagram', liveDraft = false } = {}) {
  if (!item || !item.id) {
    throw new Error('Missing content item.');
  }
  if (item.approval !== 'approved') {
    throw new Error(`Owner gate locked: ${item.id} must be approved before queuing.`);
  }
  if (!hasRealMedia(item)) {
    throw new Error(`Media gate locked: attach a real media URL to ${item.id} before queuing.`);
  }

  const res = await fetch(`${WORKER_API_BASE}/api/publish/queue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content_id: item.id,
      media_url: item.mediaUrl.trim(),
      scheduled_for: scheduledFor,
      channel,
      brand_id: METRICOOL_BRAND_ID,
      timezone: METRICOOL_TIMEZONE,
      live_draft: Boolean(liveDraft),
      owner_confirm: true,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Queue request failed (${res.status})`);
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

  appEl.innerHTML = items.map(item => {
    const canQueue = item.approval === 'approved' && hasRealMedia(item);
    const queueHint = item.approval !== 'approved'
      ? 'Approve first'
      : (!hasRealMedia(item) ? 'Attach real media URL first' : `Ready for Brand ${METRICOOL_BRAND_ID}`);

    return `
      <div class="card" style="margin-bottom:12px;">
        <h3>${escapeHtml(item.title)}</h3>
        <p class="agent-meta">
          ID: <code>${escapeHtml(item.id)}</code> · Type: ${escapeHtml(item.type || 'draft')} · Product: ${escapeHtml(item.product || 'Quiet Nook Goods')} · Owner Status: <strong>${escapeHtml(item.approval || 'pending')}</strong>
        </p>
        <p style="font-size:0.86rem;white-space:pre-line;">${escapeHtml(item.caption || '')}</p>
        <input class="field" type="text" placeholder="Optional owner notes..." data-approval-notes="${escapeHtml(item.id)}" value="${escapeHtml(item.ownerNotes || '')}" />
        <input class="field" style="margin-top:8px;" type="url" placeholder="Real media URL (required to queue Metricool draft)..." data-media-url="${escapeHtml(item.id)}" value="${escapeHtml(item.mediaUrl || '')}" />
        <div class="row-actions">
          <button class="btn btn-primary" type="button" data-approve="${escapeHtml(item.id)}">Approve (Clears for ORBIT Prep)</button>
          <button class="btn btn-sage" type="button" data-changes="${escapeHtml(item.id)}">Request Changes</button>
          <button class="btn" type="button" data-reject="${escapeHtml(item.id)}">Reject</button>
          <button class="btn btn-sage" type="button" data-queue-draft="${escapeHtml(item.id)}" ${canQueue ? '' : 'disabled'} title="${escapeHtml(queueHint)}">
            Queue Metricool Draft
          </button>
        </div>
        ${item.queueId ? `<p class="agent-meta" style="margin-top:8px;">Queued: <code>${escapeHtml(item.queueId)}</code> (${escapeHtml(item.publishStatus || 'queued_draft_only')})</p>` : ''}
      </div>
    `;
  }).join('');

  const handleDecision = async (contentId, decision, defaultNote) => {
    const item = items.find(x => x.id === contentId);
    if (!item) return;
    const notes = appEl.querySelector(`[data-approval-notes="${CSS.escape(contentId)}"]`)?.value.trim() || defaultNote;
    const mediaInput = appEl.querySelector(`[data-media-url="${CSS.escape(contentId)}"]`)?.value.trim() || '';
    const approvalId = item.approvalRecordId || `apr_${contentId}`;
    try {
      await submitApprovalDecision({ id: approvalId, contentId, decision, ownerNotes: notes });
      item.approval = decision;
      item.ownerNotes = notes;
      item.approvalRecordId = approvalId;
      if (mediaInput) {
        item.mediaUrl = mediaInput;
        item.isDemo = false;
      }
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

  appEl.querySelectorAll('[data-queue-draft]').forEach(btn => {
    btn.onclick = async () => {
      const contentId = btn.dataset.queueDraft;
      const item = items.find(x => x.id === contentId);
      if (!item) return;
      const mediaInput = appEl.querySelector(`[data-media-url="${CSS.escape(contentId)}"]`)?.value.trim() || '';
      if (mediaInput) {
        item.mediaUrl = mediaInput;
        item.isDemo = false;
      }
      btn.disabled = true;
      try {
        const channel = item.type === 'video_reel' ? 'instagram_reel' : 'instagram';
        const result = await queueMetricoolDraft(item, { channel });
        item.queueId = result.queue_id;
        item.publishStatus = result.publish_status || 'queued_draft_only';
        state.auditLog = state.auditLog || [];
        state.auditLog.push(`[AUDIT] Queued ${contentId} (${result.queue_id}) for Metricool Brand ${METRICOOL_BRAND_ID}.`);
        if (typeof onSave === 'function') onSave();
        if (typeof refreshAll === 'function') await refreshAll();
        window.renderLibraryAndApprovals(state, onSave, refreshAll);
        window.showToast?.(`Queued ${contentId} (${result.queue_id})`);
      } catch (err) {
        window.showToast?.(err.message);
        window.renderLibraryAndApprovals(state, onSave, refreshAll);
      }
    };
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
      <div class="card"><div class="kpi-label">Metricool (Brand ${METRICOOL_BRAND_ID})</div><div class="kpi-value">—</div><div class="kpi-sub">Timezone: ${METRICOOL_TIMEZONE} · Pending API</div></div>
    `;
  }
};
