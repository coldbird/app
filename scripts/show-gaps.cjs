const s = require('../coverage/coverage-summary.json');
const total = s.total;
console.log('TOTAL Stmts:', total.statements.pct + '%', 'Branch:', total.branches.pct + '%', 'Funcs:', total.functions.pct + '%', 'Lines:', total.lines.pct + '%');
console.log('---');
const gaps = [];
for (const [file, data] of Object.entries(s)) {
  if (file === 'total') continue;
  const d = data;
  if (d.statements.pct < 100 || d.branches.pct < 100 || d.functions.pct < 100 || d.lines.pct < 100) {
    gaps.push({
      file: file.replace('/Users/soni/work/elitale/coldbirds-app/', ''),
      stmts: d.statements.pct,
      branch: d.branches.pct,
      funcs: d.functions.pct,
      lines: d.lines.pct,
      uncoveredStmts: d.statements.total - d.statements.covered,
      uncoveredBranch: d.branches.total - d.branches.covered,
      uncoveredFuncs: d.functions.total - d.functions.covered,
      uncoveredLines: d.lines.total - d.lines.covered
    });
  }
}
gaps.sort((a, b) => a.stmts - b.stmts);
gaps.forEach(g => console.log(g.file, 'S:' + g.stmts + '%', 'B:' + g.branch + '%', 'F:' + g.funcs + '%', 'L:' + g.lines + '%', '(uncov S:' + g.uncoveredStmts + ' B:' + g.uncoveredBranch + ' F:' + g.uncoveredFuncs + ' L:' + g.uncoveredLines + ')'));
console.log('Total gaps:', gaps.length);
