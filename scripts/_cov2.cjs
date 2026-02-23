const path = require('path');
const cov = require(path.join(__dirname, '..', 'coverage', 'coverage-final.json'));
const key = Object.keys(cov).find(k => k.includes('domain-onboarding-wizard.tsx'));
if (!key) { console.log('NOT FOUND'); process.exit(0); }
const data = cov[key];

// Uncovered statements
const uncStmts = Object.entries(data.s).filter(([,v]) => v === 0).map(([k]) => k);
console.log('=== UNCOVERED STATEMENTS (' + uncStmts.length + ') ===');
uncStmts.forEach(id => {
  const loc = data.statementMap[id];
  console.log('Stmt ' + id + ': L' + loc.start.line + ':' + loc.start.column + ' - L' + loc.end.line + ':' + loc.end.column);
});

// Uncovered branches
console.log('\n=== UNCOVERED BRANCHES ===');
Object.entries(data.b).forEach(([id, counts]) => {
  counts.forEach((c, i) => {
    if (c === 0) {
      const bm = data.branchMap[id];
      const loc = bm.locations ? bm.locations[i] : bm.loc;
      console.log('Branch ' + id + ' arm ' + i + ' (' + bm.type + '): L' + loc.start.line + ':' + loc.start.column + ' - L' + loc.end.line + ':' + loc.end.column);
    }
  });
});

// Uncovered functions
console.log('\n=== UNCOVERED FUNCTIONS ===');
Object.entries(data.f).filter(([,v]) => v === 0).forEach(([id]) => {
  const fn = data.fnMap[id];
  console.log('Fn ' + id + ' (' + fn.name + '): L' + fn.loc.start.line + ' - L' + fn.loc.end.line);
});

// Unique uncovered lines sorted
const lines = new Set();
uncStmts.forEach(id => {
  const loc = data.statementMap[id];
  for (let l = loc.start.line; l <= loc.end.line; l++) lines.add(l);
});
console.log('\n=== UNCOVERED LINES (sorted) ===');
console.log([...lines].sort((a,b)=>a-b).join(', '));
