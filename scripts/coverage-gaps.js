const data = require('/Users/soni/work/elitale/mailbox-management/coverage/coverage-final.json');
const files = Object.entries(data)
  .map(([path, info]) => {
    const s = info.s || {};
    const total = Object.keys(s).length;
    const covered = Object.values(s).filter(v => v > 0).length;
    const pct = total ? (covered / total * 100).toFixed(1) : '100.0';
    const uncoveredLines = [];
    if (info.statementMap) {
      Object.entries(info.s).forEach(([k, v]) => {
        if (v === 0) {
          const loc = info.statementMap[k];
          if (loc) uncoveredLines.push(loc.start.line);
        }
      });
    }
    return {
      path: path.replace(process.cwd() + '/', ''),
      pct: parseFloat(pct),
      uncovered: total - covered,
      lines: [...new Set(uncoveredLines)].sort((a, b) => a - b).join(',')
    };
  })
  .filter(f => f.pct < 100)
  .sort((a, b) => a.pct - b.pct);

files.forEach(f => console.log(`${f.pct}% | ${f.path} | ${f.uncovered} stmts | lines: ${f.lines}`));
console.log(`\nTotal files needing coverage: ${files.length}`);
