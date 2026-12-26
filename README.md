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
