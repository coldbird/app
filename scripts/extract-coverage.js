const cov = require('../coverage/coverage-final.json');
const key = Object.keys(cov).find(k => k.includes('admin-sequencer-panel'));
if (key) {
  const f = cov[key];
  const uncStmt = Object.entries(f.statementMap).filter(([k]) => f.s[k] === 0).map(([k,v]) => v.start.line);
  const uncBranch = Object.entries(f.branchMap).filter(([k]) => f.b[k].some(c => c === 0)).map(([k,v]) => ({line: v.loc.start.line, type: v.type, locs: v.locations ? v.locations.map(l => l.start.line) : []}));
  const uncFn = Object.entries(f.fnMap).filter(([k]) => f.f[k] === 0).map(([k,v]) => ({name: v.name, line: v.loc.start.line}));
  console.log('Uncovered stmt lines:', JSON.stringify([...new Set(uncStmt)].sort((a,b)=>a-b)));
  console.log('Uncovered branches:', JSON.stringify(uncBranch));
  console.log('Uncovered functions:', JSON.stringify(uncFn));
} else {
  console.log('Not found. Keys:', Object.keys(cov).filter(k => k.includes('admin')));
}
