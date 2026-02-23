const d = JSON.parse(require("fs").readFileSync("/dev/stdin", "utf8"));
Object.entries(d.coverageMap).forEach(function (entry) {
  var path = entry[0], cov = entry[1];
  var short = path.replace(/.*src\/app\//, "");
  if (short.includes("auth") || short.includes("api") || short.includes("error") || short.includes("not-found")) return;
  var b = cov.b;
  var totalB = 0; var coveredB = 0;
  Object.values(b).forEach(function (arr) { arr.forEach(function (v) { totalB++; if (v > 0) coveredB++; }); });
  if (totalB === coveredB) return;
  var bm = cov.branchMap;
  var uncov = [];
  Object.entries(bm).forEach(function (e) { var k = e[0], v = e[1]; if (b[k].includes(0)) uncov.push(v.loc.start.line); });
  console.log(short + ": " + coveredB + "/" + totalB + " uncov:" + [...new Set(uncov)].join(","));
});
