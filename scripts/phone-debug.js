const d = require('./coverage/coverage-final.json');
for (const [path, info] of Object.entries(d)) {
  if (!path.includes('phone-step')) continue;
  const s = info.s;
  const sm = info.statementMap;
  for (const [k, v] of Object.entries(s)) {
    if (v === 0) {
      const loc = sm[k];
      console.log(`s[${k}]=${v} L${loc.start.line}:${loc.start.column}-L${loc.end.line}:${loc.end.column}`);
    }
  }
}
