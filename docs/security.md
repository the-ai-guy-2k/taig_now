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
