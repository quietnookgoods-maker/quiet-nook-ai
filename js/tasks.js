window.renderTasks = function(state, onSave) {
  const filter = document.getElementById('task-status-filter')?.value || 'all';
  const rows = state.tasks.filter(t => filter === 'all' || t.status === filter);
  document.getElementById('tasks-tbody').innerHTML = rows.map(t => `
    <tr>
      <td><strong>${t.id}</strong></td>
      <td>${t.title}<div style="font-size:0.78rem;color:var(--text-muted);">${t.product || ''} · ${t.notes || ''}</div></td>
      <td><span class="badge badge-neutral">${t.owner.toUpperCase()}</span></td>
      <td><span class="badge ${t.status === 'failed' ? 'badge-err' : 'badge-warn'}">${t.status.replaceAll('_', ' ')}</span></td>
      <td>
        <select data-task-id="${t.id}" class="task-status-select" style="width:auto;padding:5px 8px;font-size:0.8rem;">
          ${['waiting','assigned','running','under_review','needs_correction','awaiting_owner_approval','approved','scheduled','published','failed']
            .map(s => `<option value="${s}" ${t.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </td>
    </tr>
  `).join('');

  document.querySelectorAll('.task-status-select').forEach(sel => {
    sel.onchange = () => {
      const task = state.tasks.find(x => x.id === sel.dataset.taskId);
      if (!task) return;
      if (sel.value === 'published') {
        window.showToast('Blocked: Use Approval Centre to explicitly approve before publishing.');
        sel.value = task.status;
        return;
      }
      task.status = sel.value;
    state.auditLog.push(`[AUDIT] Task ${task.id} set to ${task.status} (demo).`);
    onSave();
    window.renderTasks(state, onSave);
```[cite: 16]

And replace them with this:
    task.status = sel.value;
    state.auditLog.push(`[AUDIT] Task ${task.id} set to ${task.status}.`);
    onSave();
    window.renderTasks(state, onSave);

    if (window.QuietNookAPI?.updateTaskStatus) {
      window.QuietNookAPI.updateTaskStatus(task.id, task.status)
        .then(() => {
          if (window.showToast) window.showToast(`Saved ${task.id} → ${task.status} to D1`);
        })
        .catch((err) => {
          console.error(err);
          if (window.showToast) window.showToast(`D1 sync failed for ${task.id}`);
        });
    };
    };
  });
};
