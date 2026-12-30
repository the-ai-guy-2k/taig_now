# TAIG NOW

Private operational front desk for small owner-operator businesses.

Version 1 is two doors: Muse for conversation and TAIG NOW over HTTPS for the durable owner view. Version 5, later, is one door. This MVP proves one win end to end: a salesperson submits an email for approval, Tee reviews the full exact body in TAIG NOW, Tee approves, rejects, or requests changes, the decision returns through the API, and audit proof is preserved.

## Run locally (staging only)

```bash
npm test
npm start
```

Open `http://127.0.0.1:4177`.

Seeded local staging users only:

- Tee approver: `tee@taig.local` / `tee-demo-only`
- Test salesperson: `sales@taig.local` / `sales-demo-only`

These are demo credentials for local staging. They are not production credentials and must be replaced before any live deployment.

## Layout defaults

- Phone: Bottom Tabs with Business First home.
- Desktop: Sidebar with Split Detail.
- Visual standard: calm light gray-blue, muted navy, cyan, and gold.

## First functions

Request, approval, status, archive, notifications, audit.

First sources are seeded through the API. Gmail, Google Drive, and Outlook population come later, after operator approval and scoped-key controls are proven.

## Modules
TAIG NOW core engine with modules under one umbrella. MVP is TAIG NOW Core 1.0 approvals. Modules are later versions: TAIG Books 1.1 money/jobs spine prototype, Scheduler 1.2 planned stub, CRM 1.3, Inventory / Parts 1.4, Documents / E-sign 1.5, and Marketing Follow-up 1.6 planned. See `docs/modules.md` and `docs/taig-books.md`. Demo Books data is fictional only.

## Version Convention
TAIG NOW core is Version 1 / 1.0 and is the MVP approval core. Modules are not part of the MVP build; each module added to the core gets the next 1.x version unless Tee changes the order.

| Version | Name | Status |
|---|---|---|
| 1.0 | TAIG NOW Core | MVP approval core |
| 1.1 | TAIG Books | Later-version prototype built for proof, not MVP scope |
| 1.2 | Scheduler | Planned stub |
| 1.3 | CRM | Planned |
| 1.4 | Inventory / Parts | Planned |
| 1.5 | Documents / E-sign | Planned |
| 1.6 | Marketing Follow-up | Planned |
