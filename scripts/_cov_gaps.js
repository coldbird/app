var d = JSON.parse(require("fs").readFileSync("coverage/coverage-final.json","utf8"));
var targets = ["customer-list-client","profile-list-client","mailbox-list-embedded","admin-step-totp","onboarding-modal","admin-credentials-card","admin-mailbox-wizard","admin-mailbox-detail","booking-list-client","domain-list-client","quick-book-dialog","apply-to-all-dialog","health-check-button","dns-record-table","email-reader","mailbox-header","health-settings-card","health-mailbox-table","health-heatmap-card","health-rates-chart","health-analytics-chart","customer-profiles-card","onboarding-wrapper","tag-list-client","warmup-strategy-list-client","admin-degraded-table","admin-domain-health-table","admin-health-dashboard","sequencer-list-client","domain-provider-list-client"];
Object.keys(d).forEach(function(f) {
  var n = f.split("/").pop().replace(/\.tsx?$/,"");
  if (targets.indexOf(n) === -1) return;
  var cov = d[f];
  var uncB = [];
  Object.keys(cov.branchMap).forEach(function(k) {
    cov.b[k].forEach(function(count, idx) {
      if (count === 0) uncB.push(cov.branchMap[k].loc.start.line);
    });
  });
  var uncF = [];
  Object.keys(cov.fnMap).forEach(function(k) {
    if (cov.f[k] === 0) uncF.push(cov.fnMap[k].loc.start.line);
  });
  // uncovered statements
  var uncS = [];
  Object.keys(cov.statementMap).forEach(function(k) {
    if (cov.s[k] === 0) uncS.push(cov.statementMap[k].start.line);
  });
  if (uncB.length > 0 || uncF.length > 0 || uncS.length > 0) {
    var unique = function(arr) { return Array.from(new Set(arr)).sort(function(a,b){return a-b}); };
    console.log("\n" + n);
    if (uncS.length) console.log("  uncovStmt:", JSON.stringify(unique(uncS)));
    if (uncB.length) console.log("  uncovBranch:", JSON.stringify(unique(uncB)));
    if (uncF.length) console.log("  uncovFunc:", JSON.stringify(unique(uncF)));
  }
});
