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

## Module Architecture
Core engine: identity, roles, requests, approvals, archive, notifications, audit, module registry. Modules register in `modules/registry.js` and expose routes/views under the TAIG NOW umbrella. TAIG NOW Core 1.0 is the MVP. TAIG Books 1.1 is a later-version prototype, Scheduler 1.2 is planned-stub, CRM 1.3, Inventory / Parts 1.4, Documents / E-sign 1.5, and Marketing Follow-up 1.6 are planned.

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
