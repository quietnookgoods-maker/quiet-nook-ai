const APPROVALS_API_BASE = 'https://quiet-nook-ai.quietnook-ai.workers.dev';

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function submitApprovalDecision({ id, contentId, decision, ownerNotes = '' }) {
  if (!id || !contentId || !['approved', 'rejected', 'changes_requested'].includes(decision)) {
    throw new Error("Provide id, contentId, and decision ('approved', 'rejected', or 'changes_requested').");
  }

  const res = await fetch(`${APPROVALS_API_BASE}/api/approvals`, {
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

export function renderApprovalsList(state, onSave, refreshAll) {
  const appEl = document.getElementById('approvals-list');
  if (!appEl) return;

  const items = state.library || [];
  appEl.innerHTML = items.map((item) => `
    <div class="card" style="margin-bottom:12px;">
      <h3>${escapeHtml(item.title)}</h3>
      <p class="agent-meta">
        ID: <code>${escapeHtml(item.id)}</code> · Type: ${escapeHtml(item.type)} · Product: ${escapeHtml(item.product)} · Owner Status: <strong>${escapeHtml(item.approval || 'pending')}</strong>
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
    const item = items.find((x) => x.id === contentId);
    if (!item) return;

    const noteInput = appEl.querySelector(`[data-approval-notes="${CSS.escape(contentId)}"]`);
    const notes = noteInput?.value.trim() || defaultNote;
    const approvalId = item.approvalRecordId || `apr_${contentId}`;

    try {
      await submitApprovalDecision({
        id: approvalId,
        contentId,
        decision,
        ownerNotes: notes,
      });
      item.approval = decision;
      item.ownerNotes = notes;
      item.approvalRecordId = approvalId;
      state.auditLog.push(`[AUDIT] Owner marked ${contentId} as ${decision}.`);
      if (typeof onSave === 'function') onSave();
      if (typeof refreshAll === 'function') await refreshAll();
      window.showToast?.(`Saved ${decision} for ${contentId}`);
    } catch (err) {
      window.showToast?.(err.message);
    }
  };

  appEl.querySelectorAll('[data-approve]').forEach((btn) => {
    btn.onclick = () => handleDecision(btn.dataset.approve, 'approved', 'Approved for ORBIT prep');
  });
  appEl.querySelectorAll('[data-changes]').forEach((btn) => {
    btn.onclick = () => handleDecision(btn.dataset.changes, 'changes_requested', 'Changes requested');
  });
  appEl.querySelectorAll('[data-reject]').forEach((btn) => {
    btn.onclick = () => handleDecision(btn.dataset.reject, 'rejected', 'Rejected by owner');
  });
}
