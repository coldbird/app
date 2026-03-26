# Cron Jobs — coldBirds

> All scheduled jobs that keep the platform healthy. Each is a simple HTTP GET endpoint protected by `CRON_SECRET`.

---

## Prerequisites

| Variable | Description |
|---|---|
| `APP_URL` | Base URL of the deployed app (e.g. `https://app.coldbirds.com`) |
| `CRON_SECRET` | Shared secret set in `.env` — must match the server's `process.env.CRON_SECRET` |

---

## Jobs

### 1. Health Check

| Field | Value |
|---|---|
| **Endpoint** | `GET /api/cron/health-check` |
| **Frequency** | Every 6 hours (`0 */6 * * *`) |
| **Auth** | `Authorization: Bearer $CRON_SECRET` |
| **Purpose** | Fetches warmup analytics from sequencer providers (Instantly, etc.) for **all** active mailboxes, computes inbox/spam rates, health scores, detects degradation, auto-suspends if enabled, and updates domain-level health flags. |
| **Duration** | ~30–120s depending on mailbox count (batched provider API calls) |

**What it does:**

1. Finds all active/warming mailboxes linked to an active sequencer
2. Fetches warmup analytics from the provider API (last 7 days)
3. Computes per-mailbox health score and inbox placement rate
4. Flags mailboxes as degraded if inbox rate < threshold (default 90%)
5. Creates `MailboxHealthSnapshot` records for historical tracking
6. Recomputes domain-level degradation (≥75% degraded mailboxes → domain degraded)
7. Auto-suspends degraded mailboxes if user has enabled auto-suspend in health settings

**Manual run:**

```bash
curl -s -X GET \
  "${APP_URL}/api/cron/health-check" \
  -H "Authorization: Bearer ${CRON_SECRET}" | jq .
```

---

### 2. Daily Health Summary

| Field | Value |
|---|---|
| **Endpoint** | `GET /api/cron/health-summary` |
| **Frequency** | Once daily at 1:00 AM UTC (`0 1 * * *`) |
| **Auth** | `Authorization: Bearer $CRON_SECRET` |
| **Purpose** | Aggregates yesterday's health snapshots into `MailboxDailySummary` records used by the analytics dashboard (sparklines, heatmap, provider comparison, trend indicators). |
| **Duration** | ~5–15s |

**What it does:**

1. Reads all `MailboxHealthSnapshot` records
2. Filters to yesterday's date (unless `?backfill=true`)
3. Upserts `MailboxDailySummary` rows with aggregated metrics per mailbox per day
4. These summaries power the analytics dashboard charts

**Manual run (yesterday only):**

```bash
curl -s -X GET \
  "${APP_URL}/api/cron/health-summary" \
  -H "Authorization: Bearer ${CRON_SECRET}" | jq .
```

**Backfill all historical data (one-time):**

```bash
curl -s -X GET \
  "${APP_URL}/api/cron/health-summary?backfill=true" \
  -H "Authorization: Bearer ${CRON_SECRET}" | jq .
```

---

## Cron Schedule Summary

| Job | Schedule | Cron Expression | Run Order |
|---|---|---|---|
| Health Check | Every 6 hours | `0 */6 * * *` | 1st |
| Daily Summary | Daily at 1:00 AM UTC | `0 1 * * *` | 2nd (after health check produces snapshots) |
| Spam Test Dispatch | Daily at 8:00 AM UTC | `0 8 * * *` | 3rd (sends spam test emails to seed mailboxes) |
| Spam Test Collect | Daily at 8:05 AM UTC | `5 8 * * *` | 4th (fetches placement results, 5 min after dispatch) |

---

## Deployment

Use the provided script to install all crons on an Ubuntu server:

```bash
# One-command deploy (upserts — safe to run multiple times)
sudo bash scripts/deploy-crons.sh
```

The script reads `APP_URL` and `CRON_SECRET` from environment or `.env` file, creates a dedicated crontab file at `/etc/cron.d/coldbirds`, and sets proper permissions.

See [scripts/deploy-crons.sh](../scripts/deploy-crons.sh) for details.
