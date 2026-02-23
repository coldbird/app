const cov = require('../coverage/coverage-final.json');
const targets = ['inline-reply-form', 'booking-list-client', 'phone-step', 'health-check-button', 'create-sequencer-form', 'admin-mailbox-detail', 'apply-to-all-dialog', 'admin-credentials-card', 'admin-quick-activate', 'onboarding-modal', 'instantly.provider'];
for (const f of targets) {
  const key = Object.keys(cov).find(k => k.includes(f));
  if (!key) continue;
  const e = cov[key];
  const ub = [];
  for (const [id, cnt] of Object.entries(e.b)) {
    cnt.forEach((v, i) => { if (v === 0) ub.push('branch ' + id + '[' + i + '] L' + e.branchMap[id].loc.start.line); });
  }
  const uf = [];
  for (const [id, cnt] of Object.entries(e.f)) {
    if (cnt === 0) uf.push('fn ' + id + ' ' + e.fnMap[id].name + ' @L' + e.fnMap[id].loc.start.line);
  }
  if (ub.length || uf.length) {
    console.log('--- ' + f + ' ---');
    ub.forEach(u => console.log('  ' + u));
    uf.forEach(u => console.log('  ' + u));
  }
}
