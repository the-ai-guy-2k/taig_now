# App Owner View

The app owner controls accounts, roles, partitions, approvals, archive, audit, source population, and revocation.

MVP roles:
- Approver: Tee. Reviews full exact request body and decides.
- Requester: one test salesperson. Creates requests and receives decision status.

Rules:
- A requester cannot approve their own request.
- Every decision records actor, decision, note, request version, and time.
- Archive search preserves decided and pending work.
- Notifications tell the requester and approver what changed.
- Source population starts API-seeded. Gmail, Drive, and Outlook require operator approval and scoped keys later.
