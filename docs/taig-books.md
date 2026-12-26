# TAIG Books

TAIG Books is Version 1.1, the first later-version TAIG NOW module and not part of the Version 1.0 MVP core: a QuickBooks-like money and jobs spine for small owner-operator work, without copying QuickBooks or pretending to be accounting software.

## Questions It Answers
- Who owes Tee money?
- What job owes money?
- What bill or payment is coming?
- What was estimated, invoiced, paid, spent, and kept as profit per job?

## MVP Records
Customers, jobs, estimates, invoices, payments, expenses, receipts, and upcoming bills.

Seed data is fictional demo data only: Demo Body Shop, Demo Lawn Co, Demo Retail Store, demo invoices, demo payments, demo expenses, demo receipts, and demo bills. No real customers, balances, bank data, or private operator data are in the repo.

## Money Math
Amounts are stored as integer cents. Invoice balance is invoice amount minus payments for that invoice. Receivables are open invoice balances. Overdue is open balance with due date before today. Billed profit per job is invoiced minus expenses. Cash profit per job is collected minus expenses.

Demo seed proof: receivables $1,700.00, overdue $500.00, invoiced $2,350.00, collected $650.00, expenses $294.00, upcoming bills $254.00. Demo Body Shop owes $500.00 overdue on Business cards and intake setup. Demo Lawn Co owes $1,200.00 on Front desk pilot.

## API
- `GET /api/modules`
- `GET /api/modules/taig-books/summary`
- `GET /api/modules/taig-books/upcoming`
- `GET /api/modules/taig-books/profit-per-job`
- `GET /api/modules/taig-books/customers|jobs|estimates|invoices|payments|expenses|receipts|bills`
- `POST /api/modules/taig-books/customers|jobs|invoices|payments|expenses`
- `GET /api/modules/scheduler/summary`

## Roles
Approver has full TAIG Books read and write. Requester gets limited summary counts and totals only, no financial detail collections, and no financial writes.

## Not Yet
Bank feeds, tax filing, payroll, payment processing, real receipt file storage, and accounting reports are not MVP. They require separate approval, security review, and staging proof.
