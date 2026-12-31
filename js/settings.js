// Command NOVA -> Real Cloudflare D1 /api/tasks runner
window.submitNovaDirective = async function submitNovaDirective(cmd) {
  const title = (cmd || '').trim();
  if (!title) return;

  const base = window.QUIET_NOOK_API_BASE || 'https://quiet-nook-ai-worker.quietnook-ai.workers.dev';
  const taskId = 'task_' + Date.now();

  try {
    const res = await fetch(`${base}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: taskId,
        title,
        content_type: 'nova_directive',
        product_name: 'Quiet Nook Goods',
        owner_agent_id: 'agent_nova',
        status: 'waiting',
        priority: 'high',
        notes: 'Dispatched via Command NOVA'
      })
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    if (window.state && Array.isArray(window.state.tasks)) {
      window.state.tasks.unshift(data.task || { id: taskId, title, status: 'waiting' });
    }
    if (typeof window.showToast === 'function') {
      window.showToast(`NOVA directive queued in D1 (${taskId})`);
    }
    return data;
  } catch (err) {
    if (typeof window.showToast === 'function') {
      window.showToast(`NOVA directive failed: ${err.message}`);
    }
    throw err;
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('[data-nova-form], #nova-form');
  const input = document.querySelector('[data-nova-input], #nova-input, textarea[placeholder*="NOVA"]');
  const btn = Array.from(document.querySelectorAll('button')).find(b => /Log Directive/i.test(b.textContent || ''));

  if (btn && !btn.dataset.novaWired) {
    btn.dataset.novaWired = '1';
    btn.textContent = 'Dispatch to NOVA (D1)';
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const cmd = input ? input.value : '';
      await window.submitNovaDirective(cmd);
      if (input) input.value = '';
    });
  }

  if (form && !form.dataset.novaWired) {
    form.dataset.novaWired = '1';
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const cmd = input ? input.value : '';
      await window.submitNovaDirective(cmd);
      if (input) input.value = '';
    });
  }
});
