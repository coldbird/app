import { readFileSync } from 'fs';

const raw = readFileSync('coverage/coverage-final.json', 'utf8');
const cov = JSON.parse(raw);
const gaps = [];

for (const [file, info] of Object.entries(cov)) {
  const rel = file.replace(/.*\/mailbox-management\//, '');
  const s = info.statementMap ? Object.keys(info.statementMap).length : 0;
  const sc = info.s ? Object.values(info.s).filter(v => v > 0).length : 0;
  const b = info.branchMap ? Object.keys(info.branchMap).length : 0;
  const bc = info.b ? Object.values(info.b).flat().filter(v => v > 0).length : 0;
  const bt = info.b ? Object.values(info.b).flat().length : 0;
  const f = info.fnMap ? Object.keys(info.fnMap).length : 0;
  const fc = info.f ? Object.values(info.f).filter(v => v > 0).length : 0;
  if (s !== sc || bt !== bc || f !== fc) {
    gaps.push({ file: rel, stmts: s - sc, branches: bt - bc, funcs: f - fc });
  }
}

gaps.sort((a, b) => (b.stmts + b.branches + b.funcs) - (a.stmts + a.branches + a.funcs));
gaps.forEach(g => console.log(`${g.stmts}s ${g.branches}b ${g.funcs}f  ${g.file}`));
console.log('---');
console.log('Total files with gaps:', gaps.length);
console.log('Total uncovered stmts:', gaps.reduce((a, g) => a + g.stmts, 0));
console.log('Total uncovered branches:', gaps.reduce((a, g) => a + g.branches, 0));
console.log('Total uncovered funcs:', gaps.reduce((a, g) => a + g.funcs, 0));
