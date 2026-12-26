# Architecture

Version 1: two doors.
- Muse door: Tee talks to Tim; salesperson talks to their Muse.
- TAIG NOW HTTPS door: durable views, functions, requests, approvals, status, archive, notifications, and audit.

MVP components:
- Node built-in HTTP server, no heavy runtime dependencies.
- Static frontend with phone Bottom Tabs/Business First and desktop Sidebar/Split Detail.
- In-memory seeded store for staging proof, with API seed reset.
- REST API for login, requests, decisions, decision return, notifications, audit, and health.

Future:
- Persistent database, scoped API keys, operator partitions, source population after approval, listener inbox through GitHub-reviewed code, staging and automated deploy.
- Version 5 one door remains later and is not claimed by this MVP.
