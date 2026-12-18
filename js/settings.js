window.initSettingsAndCommand = function(state, onSave, refreshAll) {
  const form = document.getElementById('nova-command-form');
  form.onsubmit = (e) => {
    e.preventDefault();
    const input = document.getElementById('nova-command-input');
    const cmd = input.value.trim();
    if (!cmd) return;
    const id = 'TSK-' + Math.floor(300 + Math.random() * 699);
    state.tasks.unshift({ id, title: cmd, type: 'nova_directive', product: 'Quiet Nook Goods', owner: 'nova', status: 'waiting', notes: 'Logged via Command NOVA (Phase 1 UI)' });
    state.agents.nova.logs.push(`[DEMO-CMD] "${cmd}"`);
    state.auditLog.push(`[AUDIT] Command NOVA: "${cmd}"`);
    input.value = '';
    onSave();
    refreshAll();
    window.showToast('Directive logged for NOVA (local demo)');
  };

  document.getElementById('reset-demo-btn').onclick = () => {
    const fresh = window.QuietNookState.reset();
    Object.keys(state).forEach(k => delete state[k]);
    Object.assign(state, fresh);
    refreshAll();
    window.showToast('Demo state reset');
  };
};
