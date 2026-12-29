window.renderAgents = function (state, openWorkspaceCb) {
  const ids = ['nova', 'pixel', 'muse', 'sentry', 'orbit', 'pulse'];
  const html = ids.map(id => {
    const a = state.agents[id];
    const errBadge = a.errors > 0
      ? `<span class="badge badge-err">${a.errors} error</span>`
      : `<span class="badge badge-ok">0 errors</span>`;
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

window.renderAgentWorkspace = function (state, agentId, onSave) {
  const a = state.agents[agentId];
  if (!a) return;

  const tasks = state.tasks.filter(t => t.owner === agentId);
  const el = document.getElementById('agent-workspace-content');

  const pixelToolHtml = agentId === 'pixel' ? `
    <div class="card" id="pixel-attach-card" style="margin-top:16px;">
      <h3>PIXEL — Attach Media (No-R2)</h3>
      <form id="pixel-attach-form" style="display:grid;gap:10px;margin-top:10px;">
        <label style="font-size:0.86rem;color:var(--text-main);">
          Draft ID (required to save media_url on D1 draft)
          <input id="pixel-draft-id" name="draft_id" type="text" class="field" value="draft_1797689177493" placeholder="draft_1797689177493" style="margin-top:4px;" />
        </label>
        <label style="font-size:0.86rem;color:var(--text-main);">
          Product
          <input id="pixel-product" name="product" type="text" class="field" value="Glass Lantern Candle (170 INR)" required style="margin-top:4px;" />
        </label>
        <label style="font-size:0.86rem;color:var(--text-main);">
          HTTPS Media URL
          <input id="pixel-media-url" name="media_url" type="url" class="field" placeholder="https://raw.githubusercontent.com/.../candle.jpg" required style="margin-top:4px;" />
        </label>
        <div class="row-actions">
          <button id="pixel-submit-btn" type="submit" class="btn btn-primary">Attach Media (PIXEL)</button>
        </div>
      </form>
      <p id="pixel-status" style="margin:10px 0 0;font-size:0.86rem;color:var(--text-muted);"></p>
      <img id="pixel-preview" alt="Attached preview" style="display:none;max-width:100%;margin-top:10px;border-radius:10px;border:1px solid var(--border);" />
    </div>
  ` : '';

  el.innerHTML = `
    <div class="card">
      <div class="agent-head">
        <div>
          <h2>${a.name} — ${a.role}</h2>
          <div class="agent-meta">Independent workspace · Backend connected (Phase 2 D1)</div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:0.86rem;">
          <input type="checkbox" id="ws-enabled" ${a.enabled ? 'checked' : ''}> Enabled
        </label>
      </div>
      <div class="grid-2" style="margin-top:14px;">
        <div>
          <label class="kpi-label">Direct Command (Queues Task to D1)</label>
          <input id="ws-cmd" class="field" placeholder="e.g. Draft 3 slow-living hook ideas..." style="margin-top:6px;">
          <div class="row-actions">
            <button class="btn btn-primary" id="ws-send-cmd">Queue Command</button>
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
    ${pixelToolHtml}
    <div class="grid-2" style="margin-top:16px;">
      <div class="card">
        <h3>Agent Tasks (${tasks.length})</h3>
        <ul style="padding-left:18px;margin:10px 0 0;font-size:0.88rem;">
          ${tasks.map(t => `<li><strong>${t.id}</strong>: ${t.title} <span class="badge badge-neutral">${t.status}</span></li>`).join('') || '<li>No tasks assigned.</li>'}
        </ul>
      </div>
      <div class="card">
        <h3>Activity &amp; Error Log</h3>
        <div style="margin-top:8px;font-size:0.84rem;">
          ${a.logs.slice().reverse().map(l => `<div style="padding:5px 0;border-bottom:1px solid var(--border);">${l}</div>`).join('')}
        </div>
      </div>
    </div>
  `;

  if (agentId === 'pixel') {
    const PIXEL_ENDPOINT = 'https://quiet-nook-ai-worker.quietnook-ai.workers.dev/api/media/draft';
    const form = document.getElementById('pixel-attach-form');
    const btn = document.getElementById('pixel-submit-btn');
    const statusEl = document.getElementById('pixel-status');
    const previewEl = document.getElementById('pixel-preview');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const draftId = document.getElementById('pixel-draft-id').value.trim();
      const product = document.getElementById('pixel-product').value.trim();
      const mediaUrl = document.getElementById('pixel-media-url').value.trim();

      if (!mediaUrl.startsWith('https://')) {
        statusEl.textContent = 'Please enter a valid https:// URL.';
        return;
      }
      if (!draftId) {
        statusEl.textContent = 'Enter a Draft ID so PIXEL can attach media_url in D1.';
        return;
      }

      btn.disabled = true;
      statusEl.textContent = 'Attaching media via PIXEL...';
      try {
        const res = await fetch(PIXEL_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            draft_id: draftId,
            media_url: mediaUrl,
            media_type: 'image',
            provider: 'pixel_ui',
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        statusEl.textContent = `Attached to ${data.draft_id} (${product}).`;
        previewEl.src = mediaUrl;
        previewEl.style.display = 'block';
        a.logs.push(`[PIXEL] Attached ${mediaUrl} to ${data.draft_id} (${product}).`);
        state.auditLog.push(`[AUDIT] agent_pixel: Attached media for ${product}: ${mediaUrl}`);
        onSave();
        window.showToast('PIXEL media attached');
      } catch (err) {
        statusEl.textContent = `Error: ${err.message || err}`;
      } finally {
        btn.disabled = false;
      }
    });
  }

  document.getElementById('ws-send-cmd').onclick = async () => {
    const cmd = document.getElementById('ws-cmd').value.trim();
    if (!cmd) return;

    const id = 'task_' + Date.now();
    const ownerAgentId = 'agent_' + agentId;
    const newTask = {
      id,
      title: cmd,
      content_type: 'static_post',
      product_name: 'Quiet Nook Goods',
      owner_agent_id: ownerAgentId,
      owner: agentId,
      status: 'queued',
      priority: 'normal',
      notes: 'Sent from Agent Workspace',
    };

    state.tasks.unshift({ ...newTask, type: 'direct_command', product: 'Quiet Nook Goods', status: 'waiting' });
    a.logs.push(`[DIRECT] Owner queued: "${cmd}"`);
    state.auditLog.push(`[AUDIT] Direct command queued for ${a.name}: "${cmd}"`);
    onSave();
    window.renderAgentWorkspace(state, agentId, onSave);
    window.showToast(`Command queued for ${a.name}`);

    try {
      if (window.QuietNookAPI?.createTask) {
        await window.QuietNookAPI.createTask(newTask);
      } else {
        const res = await fetch('https://quiet-nook-ai-worker.quietnook-ai.workers.dev/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newTask),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
      }
      if (window.showToast) window.showToast(`Saved ${id} to Cloudflare D1`);
    } catch (err) {
      console.error(err);
      if (window.showToast) window.showToast(`D1 sync failed for ${id}`);
    }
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
};
