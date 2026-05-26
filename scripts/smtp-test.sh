#!/usr/bin/env bash
# send-test-email.sh — send a test email via SMTP using swaks

SMTP_HOST="mail.coldbirds.com"
SMTP_PORT=587
SMTP_USER="nikunj-soni@coldbird.online"
SMTP_PASS="02f9029df7547d0fd9eae927a6212836"
FROM="nikunj-soni@coldbird.online"
TO="dharmendrashaheagle@gmail.com"
SUBJECT="Test email from swaks"
BODY="This is a test message sent via swaks."

swaks \
  --server "$SMTP_HOST" \
  --port "$SMTP_PORT" \
  --tls \
  --auth LOGIN \
  --auth-user "$SMTP_USER" \
  --auth-password "$SMTP_PASS" \
  --from "$FROM" \
  --to "$TO" \
  --header "Subject: $SUBJECT" \
  --body "$BODY"

