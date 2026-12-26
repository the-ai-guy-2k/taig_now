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

## Release Control
The app owner sees release truth in GitHub: pull request, CI result, build artifact, staging gate, production approval, and rollback evidence. Source population and operator approvals remain separate from code deployment approval.

## Module Ownership
App owner controls module status, role permissions, seed/demo truth, and when a planned module becomes active. TAIG Books financial detail is approver-only; requester summary is limited.
