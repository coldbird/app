const d = JSON.parse(require("fs").readFileSync("coverage/coverage-summary.json", "utf8"));
const targets = [
  "quick-book-dialog", "apply-to-all-dialog", "onboarding-modal", "admin-step-totp",
  "admin-credentials-card", "admin-mailbox-detail", "admin-mailbox-wizard",
  "admin-domain-health-table", "admin-degraded-table", "admin-health-dashboard",
  "tag-list-client", "profile-list-client", "warmup-strategy-list-client",
  "sequencer-list-client", "booking-list-client", "customer-list-client",
  "domain-list-client", "domain-provider-list-client", "mailbox-list-embedded",
  "health-check-button", "health-settings-card", "health-rates-chart",
  "health-analytics-chart", "health-heatmap-card", "health-mailbox-table",
  "onboarding-wrapper", "customer-profiles-card", "dns-record-table",
  "email-reader", "mailbox-header", "onboarding-constants"
];

const found = [];
Object.keys(d).forEach(function (f) {
  if (f === "total") return;
  const n = f.split("/").pop().replace(/\.tsx?$/, "");
  if (targets.indexOf(n) === -1) return;
  const v = d[f];
  found.push(n);
  console.log(n, "S:" + v.statements.pct, "B:" + v.branches.pct, "F:" + v.functions.pct, "L:" + v.lines.pct);
});
console.log("\nFound:", found.length, "/ target:", targets.length);
