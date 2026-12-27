# TAIG NOW Sync API (OG / TimBA)
Read-only. Header `x-api-key: <scoped key>`. Keys issued by Tee only, stored server-side env `TAIG_NOW_SYNC_KEYS` (comma-separated, one per AISP), never in chat/docs/Git. Rotate by replacing env value + restart. No private client contact/secrets. No write/send/spend/deploy via API; writes require Tee approval gate in TAIG NOW.

Endpoints (GET): /api/sync/status, departments, approvals, aisp, governance, clients, calendar, subscriptions, loops, evidence.
