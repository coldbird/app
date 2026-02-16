#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────
# deploy-crons.sh — Upsert all coldBirds cron jobs on Ubuntu
#
# Usage:
#   sudo bash scripts/deploy-crons.sh
#   sudo APP_URL=https://app.coldbirds.com CRON_SECRET=xxx bash scripts/deploy-crons.sh
#
# This script is idempotent — safe to run multiple times.
# It writes to /etc/cron.d/coldbirds (system crontab), which means:
#   • No user crontab conflicts
#   • Runs as www-data (or configurable user)
#   • Survives reboots automatically
#   • Easy to inspect: cat /etc/cron.d/coldbirds
# ──────────────────────────────────────────────────────────────────────────

set -euo pipefail

# ─── Configuration ───────────────────────────────────────────────────────

CRON_FILE="/etc/cron.d/coldbirds"
CRON_USER="${CRON_USER:-www-data}"
LOG_DIR="/var/log/coldbirds"

# Load from .env if present and vars are not already set
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
ENV_FILE="${PROJECT_ROOT}/.env"

if [[ -f "$ENV_FILE" ]]; then
  # Source only APP_URL and CRON_SECRET if not already set
  if [[ -z "${APP_URL:-}" ]]; then
    APP_URL=$(grep -E '^APP_URL=' "$ENV_FILE" | cut -d'=' -f2- | tr -d '"' | tr -d "'" || true)
  fi
  if [[ -z "${CRON_SECRET:-}" ]]; then
    CRON_SECRET=$(grep -E '^CRON_SECRET=' "$ENV_FILE" | cut -d'=' -f2- | tr -d '"' | tr -d "'" || true)
  fi
fi

# Also try WEBHOOK_BASE_URL as fallback for APP_URL
if [[ -z "${APP_URL:-}" && -f "$ENV_FILE" ]]; then
  APP_URL=$(grep -E '^WEBHOOK_BASE_URL=' "$ENV_FILE" | cut -d'=' -f2- | tr -d '"' | tr -d "'" || true)
fi

# ─── Validation ──────────────────────────────────────────────────────────

if [[ -z "${APP_URL:-}" ]]; then
  echo "❌ APP_URL is not set."
  echo "   Set it via environment variable or in .env file."
  echo "   Example: APP_URL=https://app.coldbirds.com"
  exit 1
fi

if [[ -z "${CRON_SECRET:-}" ]]; then
  echo "❌ CRON_SECRET is not set."
  echo "   Set it via environment variable or in .env file."
  exit 1
fi

# Strip trailing slash from APP_URL
APP_URL="${APP_URL%/}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  coldBirds — Cron Deployment"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  APP_URL:     ${APP_URL}"
echo "  CRON_SECRET: ${CRON_SECRET:0:8}..."
echo "  CRON_USER:   ${CRON_USER}"
echo "  CRON_FILE:   ${CRON_FILE}"
echo "  LOG_DIR:     ${LOG_DIR}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ─── Setup log directory ─────────────────────────────────────────────────

mkdir -p "$LOG_DIR"
chown "$CRON_USER":"$CRON_USER" "$LOG_DIR" 2>/dev/null || true

# ─── Write cron file (upsert — overwrites previous version) ─────────────

cat > "$CRON_FILE" <<EOF
# ──────────────────────────────────────────────────────────────────────────
# coldBirds — Scheduled Jobs
# Managed by scripts/deploy-crons.sh — DO NOT EDIT MANUALLY
# Generated: $(date -u '+%Y-%m-%d %H:%M:%S UTC')
# ──────────────────────────────────────────────────────────────────────────

SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin

# ─── 1. Health Check (every 6 hours) ────────────────────────────────────
# Fetches warmup analytics from providers, computes health scores,
# flags degraded mailboxes, auto-suspends if enabled.
0 */6 * * * ${CRON_USER} curl -sf -X GET "${APP_URL}/api/cron/health-check" -H "Authorization: Bearer ${CRON_SECRET}" >> ${LOG_DIR}/health-check.log 2>&1

# ─── 2. Daily Health Summary (1:00 AM UTC) ──────────────────────────────
# Aggregates yesterday's snapshots into MailboxDailySummary records
# for the analytics dashboard (sparklines, heatmap, provider comparison).
0 1 * * * ${CRON_USER} curl -sf -X GET "${APP_URL}/api/cron/health-summary" -H "Authorization: Bearer ${CRON_SECRET}" >> ${LOG_DIR}/health-summary.log 2>&1
EOF

# ─── Set permissions ─────────────────────────────────────────────────────

chmod 644 "$CRON_FILE"
chown root:root "$CRON_FILE"

# ─── Setup log rotation ─────────────────────────────────────────────────

LOGROTATE_FILE="/etc/logrotate.d/coldbirds"
cat > "$LOGROTATE_FILE" <<EOF
${LOG_DIR}/*.log {
    weekly
    rotate 4
    compress
    missingok
    notifempty
    create 0644 ${CRON_USER} ${CRON_USER}
}
EOF

chmod 644 "$LOGROTATE_FILE"

# ─── Verify ──────────────────────────────────────────────────────────────

echo ""
echo "✅ Cron jobs deployed successfully!"
echo ""
echo "Installed crons:"
grep -E '^\d|^\*' "$CRON_FILE" | while IFS= read -r line; do
  echo "  → ${line}"
done
echo ""
echo "Useful commands:"
echo "  cat ${CRON_FILE}                    # View installed crons"
echo "  tail -f ${LOG_DIR}/health-check.log # Watch health check logs"
echo "  tail -f ${LOG_DIR}/health-summary.log # Watch summary logs"
echo "  sudo rm ${CRON_FILE}                # Remove all crons"
echo ""
