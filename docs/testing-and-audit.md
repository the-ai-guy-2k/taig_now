# Testing and Audit Evidence

Automated tests cover:
- Health endpoint.
- Login for approver and test salesperson.
- Salesperson creates email approval request with full exact body.
- Approver reads full exact body.
- Salesperson cannot approve own request.
- Approver approves, rejects, and requests changes.
- Decision API returns the decision to the salesperson.
- Notifications are created.
- Audit log records creation and decisions.
- Archive search finds decided work.

Evidence from Dec 25, 2026 local build is recorded after test and curl runs in this file.

## Evidence log

Dec 25, 2026 local staging run:

```text
$ npm test
✔ MVP salesperson email approval end to end
✔ reject and request changes decisions return through API
tests 2, pass 2, fail 0

$ PORT=4177 npm start
TAIG NOW staging http://127.0.0.1:4177

$ curl http://127.0.0.1:4177/health
{"ok":true,"service":"taig-now","version":"0.1.0"}

API flow:
create 201 pending
approve 200 approved Tee
decision-return 200 approved version 1
audit 200, latest action request.approved
frontend title TAIG NOW
```

No live deployment, no Drippy change, no client outreach, and no public launch occurred.

## TAIG Books Tests
`test/books.test.js` proves module registry, scheduler stub, Books summary math, who owes, overdue, upcoming bills, profit per job, create customer/job/invoice/payment/expense flow, receipt creation, audit entry, and requester role guard.

Persistence test: spawn server with temp SQLite DB, create+approve request, kill, restart same DB, verify approved status/next action survives.
