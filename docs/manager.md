# Manager View

TAIG NOW gives a small business one front desk for requests, approvals, status, archive, and notifications. The owner stops chasing texts and emails to find what needs a decision.

Version 1 keeps Muse and TAIG NOW as two doors. Version 5 later brings operational visibility, Muse chat-agent access, and TAIG NOW functions into one place.

MVP win: salesperson email approval end to end with full exact body, decision return through API, and audit proof.

Launch gate: own regular public repository `the-ai-guy-2k/taig_now`, pull request review, CI, staging proof, security review, backup and rollback proof, and Tee's separate approval before public launch or client outreach. No secrets or private operator data in Git.

## Delivery Pipeline
TAIG NOW delivery is GitHub Actions driven in its own public repo. Pull requests and feature pushes run install, lint, security, tests, and build artifact checks. Staging is gated. Production is manual, main-only, and approval-gated, with rollback evidence uploaded.

## Module Direction
TAIG NOW grows by modules, not by replacing the front desk. Version 1.0 core is the MVP. Modules are later 1.x versions: TAIG Books 1.1 first because money and jobs are the spine, Scheduler 1.2, CRM 1.3, Inventory / Parts 1.4, Documents / E-sign 1.5, Marketing Follow-up 1.6.
