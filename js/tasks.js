window.renderTasks = function (state, onsave) {
  const filter = document.getElementById("task-status-filter")?.value || "all";
  const tbody = document.getElementById("tasks-tbody");
  if (!tbody) return;

  const tasks = Array.isArray(state?.tasks) ? state.tasks : [];
  const rows = tasks.filter((t) => filter === "all" || t.status === filter);

  tbody.innerHTML = rows
    .map((t) => {
      const owner = t.owner || t.owner_agent_id || "unknown";
      const product = t.product || t.product_name || "";
      const notes = t.notes || "";
      const status = t.status || "waiting";
      const badgeClass =
        status === "failed"
          ? "badge-err"
          : status === "needs_correction" || status === "awaiting_owner_approval"
            ? "badge-warn"
            : "";

      const statuses = [
        "waiting",
        "assigned",
        "running",
        "under_review",
        "needs_correction",
        "awaiting_owner_approval",
        "approved",
        "scheduled",
        "published",
        "failed",
      ];

      const options = statuses
        .map(
          (s) =>
            `<option value="${s}" ${status === s ? "selected" : ""}>${s}</option>`
        )
        .join("");

      return `
        <tr>
          <td><strong>${t.id}</strong></td>
          <td>${t.title}<div style="font-size:0.78rem;color:var(--text-muted);">${product} · ${notes}</div></td>
          <td><span class="badge badge-neutral">${String(owner).toUpperCase()}</span></td>
          <td><span class="badge ${badgeClass}">${status.replaceAll("_", " ")}</span></td>
          <td>
            <select data-task-id="${t.id}" class="task-status-select" style="width:auto;padding:5px 8px;font-size:0.8rem;">
              ${options}
            </select>
          </td>
        </tr>
      `;
    })
    .join("");

  document.querySelectorAll(".task-status-select").forEach((sel) => {
    sel.onchange = () => {
      const task = tasks.find((x) => x.id === sel.dataset.taskId);
      if (!task) return;

      if (sel.value === "published") {
        window.showToast?.("Blocked: Use Approval Centre to explicitly approve before publishing.");
        sel.value = task.status;
        return;
      }

      task.status = sel.value;
      state.auditLog = state.auditLog || [];
      state.auditLog.push(`[AUDIT] Task ${task.id} set to ${task.status}.`);
      onsave?.();
      window.renderTasks(state, onsave);

      if (window.QuietNookAPI?.updateTaskStatus) {
        window.QuietNookAPI
          .updateTaskStatus(task.id, task.status)
          .then(() => {
            window.showToast?.(`Saved ${task.id} -> ${task.status} to D1`);
          })
          .catch((err) => {
            console.error(err);
            window.showToast?.(`D1 sync failed for ${task.id}`);
          });
      }
    };
  });
};
