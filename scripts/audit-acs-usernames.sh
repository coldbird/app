#!/usr/bin/env bash
# audit-acs-usernames.sh — audit ACS Email Domain MailFrom (senderUsernames)
# against ACS SmtpUsernames (the AUTH credential binding) for every
# linkedDomain on the Communication Service.
#
# Prints a per-domain summary and a detailed gap report:
#   - "Missing AUTH"          : MailFrom exists but no SmtpUsername  -> SMTP AUTH 535
#   - "AUTH exists, no MailFrom" : SmtpUsername exists but no MailFrom -> ACS rejects MAIL FROM
#
# Read-only: makes no changes.
#
# Env overrides (optional):
#   SUB, RG, ECS, ACS, DOMAINS (space-separated list)
set -euo pipefail

SUB=${SUB:-9e6e8e65-2fa8-4993-908f-7e77ae901336}
RG=${RG:-coldbirds-rg-76662a08}
ECS=${ECS:-coldbirds-ecs-76662a08}
ACS=${ACS:-coldbirds-acs-76662a08}

# Default: discover linked domains from the ACS resource
if [[ -z "${DOMAINS:-}" ]]; then
  DOMAINS=$(az rest --method get \
    --url "https://management.azure.com/subscriptions/$SUB/resourceGroups/$RG/providers/Microsoft.Communication/communicationServices/$ACS?api-version=2023-04-01" \
    2>/dev/null \
    | python3 -c "import json,sys; d=json.load(sys.stdin); print(' '.join(p.rsplit('/',1)[-1] for p in d['properties'].get('linkedDomains', [])))")
fi

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

az rest --method get \
  --url "https://management.azure.com/subscriptions/$SUB/resourceGroups/$RG/providers/Microsoft.Communication/communicationServices/$ACS/smtpUsernames?api-version=2026-03-18" \
  2>/dev/null > "$TMP/smtp.json"

for d in $DOMAINS; do
  az rest --method get \
    --url "https://management.azure.com/subscriptions/$SUB/resourceGroups/$RG/providers/Microsoft.Communication/emailServices/$ECS/domains/$d/senderUsernames?api-version=2023-04-01" \
    2>/dev/null > "$TMP/sender-$d.json" || echo '{"value":[]}' > "$TMP/sender-$d.json"
done

DOMAINS="$DOMAINS" TMP="$TMP" python3 <<'PY'
import json, os
DOMAINS = os.environ["DOMAINS"].split()
TMP = os.environ["TMP"]

smtp = json.load(open(f"{TMP}/smtp.json"))
smtp_by_domain = {}
for v in smtp.get("value", []):
    u = v.get("properties", {}).get("username", "")
    if "@" not in u:
        continue
    local, dom = u.split("@", 1)
    smtp_by_domain.setdefault(dom, set()).add(local)

print(f"{'DOMAIN':<22} {'FROM(senderUsernames)':>22}  {'AUTH(SmtpUsernames)':>20}  STATUS")
print("-" * 100)

report = []
for d in DOMAINS:
    senders = set()
    try:
        data = json.load(open(f"{TMP}/sender-{d}.json"))
        for v in data.get("value", []):
            senders.add(v["properties"]["username"])
    except Exception:
        pass
    auths = smtp_by_domain.get(d, set())
    senders_norm = {s for s in senders if s.lower() != "donotreply"}
    missing_smtp = sorted(senders_norm - auths)
    missing_from = sorted(auths - senders_norm)
    status = "OK" if (not missing_smtp and not missing_from) else "GAP"
    print(f"{d:<22} {len(senders_norm):>22}  {len(auths):>20}  {status}")
    report.append((d, missing_smtp, missing_from))

print()
print("=" * 100)
print("DETAILED GAPS")
print("  Missing AUTH       = MailFrom exists, SmtpUsername missing  -> SMTP AUTH 535")
print("  AUTH w/o MailFrom  = SmtpUsername exists, MailFrom missing  -> ACS rejects MAIL FROM")
print("=" * 100)

any_gap = False
for d, ms, mf in report:
    if ms or mf:
        any_gap = True
        print(f"\n  {d}:")
        if ms:
            print(f"    Missing AUTH ({len(ms)}):")
            for x in ms:
                print(f"       - {x}@{d}")
        if mf:
            print(f"    AUTH exists but no MailFrom ({len(mf)}):")
            for x in mf:
                print(f"       - {x}@{d}")
if not any_gap:
    print("\n  (no gaps)")
PY
