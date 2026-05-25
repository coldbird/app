#!/usr/bin/env bash
# setup-azure-sp.sh
#
# One-time bootstrap: grants the coldBirds provisioning service principal the
# two roles it needs on the subscription:
#
#   - Contributor           → create/manage Azure resources
#   - User Access Administrator → self-assign Contributor on first provisioning
#                                 (so the app never needs this script again)
#
# Safe to re-run — "already exists" errors are ignored.
#
# Prerequisites:
#   - Azure CLI installed and logged in as an Owner of the subscription
#   - AZURE_SUBSCRIPTION_ID and AZURE_SP_OBJECT_ID set in env
#     OR passed as args: ./setup-azure-sp.sh <subscription-id> <sp-object-id>
#
# How to get AZURE_SP_OBJECT_ID:
#   az ad sp show --id $AZURE_CLIENT_ID --query id -o tsv
#
# Usage:
#   ./scripts/setup-azure-sp.sh
#   ./scripts/setup-azure-sp.sh 9e6e8e65-... 50b59d91-...

set -euo pipefail

SUBSCRIPTION_ID="${1:-${AZURE_SUBSCRIPTION_ID:-}}"
SP_OBJECT_ID="${2:-${AZURE_SP_OBJECT_ID:-}}"

if [[ -z "$SUBSCRIPTION_ID" || -z "$SP_OBJECT_ID" ]]; then
  echo "ERROR: Provide subscription ID and SP object ID as args or via env vars."
  echo ""
  echo "  AZURE_SUBSCRIPTION_ID  — subscription to assign roles on"
  echo "  AZURE_SP_OBJECT_ID     — Enterprise App object ID of the provisioning SP"
  echo "                           (az ad sp show --id \$AZURE_CLIENT_ID --query id -o tsv)"
  exit 1
fi

SCOPE="/subscriptions/${SUBSCRIPTION_ID}"

assign_role() {
  local role="$1"
  echo "Assigning '${role}' to SP '${SP_OBJECT_ID}' ..."
  if az role assignment create \
       --assignee "$SP_OBJECT_ID" \
       --role "$role" \
       --scope "$SCOPE" \
       2>&1 | grep -qE "RoleAssignmentExists|already exists"; then
    echo "  Already assigned — skipped."
  else
    echo "  Done."
  fi
}

# Contributor:             create/manage Azure resources
# User Access Administrator: lets the SP call roleAssignments/write on itself
#                            (so the app auto-assigns Contributor on first run)
assign_role "Contributor"
assign_role "User Access Administrator"

echo ""
echo "Verifying:"
az role assignment list \
  --assignee "$SP_OBJECT_ID" \
  --scope "$SCOPE" \
  --output table

