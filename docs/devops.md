# DevOps Route

Repository: own regular public `the-ai-guy-2k/taig_now`. Tee corrected Dec 25, 2026: create TAIG NOW its own public repo, not private and not inside `taig_nope_portal`. Feature branch and pull request into `main`; no direct-to-main, no secrets or private operator data in Git.

Route:
1. Work on short-lived feature branches.
2. Open a pull request with intent, scope, out-of-scope, security effect, test evidence, and rollback.
3. CI runs tests on pull requests and pushes.
4. Deploy to staging and verify health, approval flow, role guards, and audit.
5. Merge to protected main only after review and green CI.
6. Automated deploy from main is the direction. Manual pull-and-rebuild is emergency recovery only, documented after use.
7. Record commit, pull request, CI result, staging result, deploy time, health check, and rollback point.

Local commands:

```bash
npm test
npm start
```

Default local port: 4177.

## GitHub Actions CI/CD
Workflow: `.github/workflows/ci.yml` in own public repo `the-ai-guy-2k/taig_now`.

Triggers: pull requests, pushes to `main` and `feature/**`, and manual `workflow_dispatch` for gated staging or production deploy.

Verify job: checkout, Node 22, install, lint (`npm run lint`), security pattern check (`npm run security`), tests (`npm test`), build artifact (`npm run build`), upload `dist/taig-now.tar.gz`.

Staging job: runs after verify only on manual staging dispatch, or on `main` push when repository variable `TAIG_NOW_STAGING_ENABLED=true`. It uses GitHub environment `staging`, repository variable `TAIG_NOW_STAGING_URL`, and secrets `TAIG_NOW_STAGING_HOST`, `TAIG_NOW_STAGING_USER`, `TAIG_NOW_STAGING_SSH_KEY`. No secret values live in the repo.

Production job: manual dispatch only, `main` only, after verify, GitHub environment `production` approval gate, repository variable `TAIG_NOW_PRODUCTION_URL`, and secrets `TAIG_NOW_PRODUCTION_HOST`, `TAIG_NOW_PRODUCTION_USER`, `TAIG_NOW_PRODUCTION_SSH_KEY`. Merge to `main` alone does not deploy production.

Rollback evidence: staging and production jobs always write and upload rollback evidence with target, commit SHA, ref, run ID, timestamp, and rollback instruction: redeploy previous known-good artifact or revert merge commit, health-check, record result.

## Persistence (Dec 26, 2026)
Small SQLite DB via Node built-in `node:sqlite`, path `TAIG_NOW_DB` or `data/taig-now.sqlite`. Whole durable store (users, requests/decisions/next actions, notifications, Books, audit; not sessions) saved on audit/notify mutations. Backup: copy DB file while service stopped or use SQLite backup; rollback: stop service, restore DB backup + previous server.js, restart, verify `/health` persistence sqlite and Books who-owes. DB files gitignored, never commit records/secrets.

## Build governance (Tee, Dec 26, 2026)
Use external AI/compute services and their credits where possible. GitHub Actions runs testing/CI feature suites. Save Muse credits for operator work: intent, decisions, verification, coordination. Tim browser is for screenshots/eyeball proof, not routine test execution.
