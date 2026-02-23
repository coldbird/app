const cov = require('../coverage/coverage-final.json');
const key = Object.keys(cov).find(k => k.includes('domain-onboarding-wizard.tsx'));
console.log('KEY:', key);
if (!key) { console.log('NOT FOUND. Keys:', Object.keys(cov).filter(k => k.includes('domain'))); process.exit(0); }
const data = cov[key];
const uncStmts = Object.entries(data.s).filter(([,v]) => v === 0).map(([k]) => k);
console.log('=== UNCOVERED STATEMENTS ===');
uncStmts.forEach(id => {
  const loc = data.statementMap[id];
  console.log('Stmt', id, ': L' + loc.start.line + '-L' + loc.end.line);
});
console.log('\n=== UNCOVERED BRANCHES ===');
Object.entries(data.b).forEach(([id, counts]) => {
  counts.forEach((c, i) => {
    if (c === 0) {
      const loc = data.branchMap[id].locations[i];
      console.log('Branch', id, 'arm', i, ': L' + loc.start.line + '-L' + loc.end.line);
    }
  });
});
console.log('\n=== UNCOVERED FUNCTIONS ===');
Object.entries(data.f).filter(([,v]) => v === 0).forEach(([id]) => {
  const loc = data.fnMap[id].loc;
  console.log('Fn', id, ':', data.fnMap[id].name, 'L' + loc.start.line + '-L' + loc.end.line);
});
// unique uncovered lines
const lines = new Set();
uncStmts.forEach(id => {
  const loc = data.statementMap[id];
  for (let l = loc.start.line; l <= loc.end.line; l++) lines.add(l);
});
console.log('\n=== UNCOVERED LINE NUMBERS (sorted) ===');
console.log([...lines].sort((a,b)=>a-b).join(', '));
