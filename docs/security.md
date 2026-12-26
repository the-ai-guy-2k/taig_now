# Security Controls

- Private repository only. No public repo, public launch, or client outreach without Tee's separate approval.
- No secrets or private operator data in Git, CI logs, screenshots, or documentation.
- Seeded demo credentials are local staging only and must be replaced before live use.
- Passwords are stored as salted hashes in the MVP seed store.
- Session tokens are random and held server-side in memory for the MVP.
- Role guard: requesters cannot approve their own requests; only approvers decide.
- Audit log records request creation, decisions, seed resets, and notification creation.
- Decision API returns status only to the requester or an approver.
- Future source population requires operator approval, scoped association keys, revocation, and partition isolation tests.
- SSH is maintenance only. Normal Muse access is through the API.
- Public exposure gate: security review, staging proof, backup proof, rollback proof, monitoring proof, and Tee approval.

## CI/CD Security
GitHub Actions uses secret references only. Required secret names are documented in `docs/devops.md`; values stay in GitHub environment secrets, never in Git, docs, screenshots, or chat. CI runs a repository secret-pattern check on every pull request and push. Staging and production deploy jobs fail closed when required secrets or URL variables are missing. Production is manual, main-only, and environment-approval gated.

## TAIG Books Security
Financial detail is approver-only. Requester role receives limited summary only and cannot write financial records. Seed Books data is fictional demo data. No bank credentials, real balances, or private operator data belong in Git.
