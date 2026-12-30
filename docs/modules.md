# TAIG NOW Modules

TAIG NOW is the core engine and umbrella. Modules sit on top of the core instead of becoming separate disconnected apps.

## Core
Core Approvals is active: requests, full exact-body approval, approve/reject/request changes, status, archive, notifications, and audit proof.

## Version 1.1 Module Prototype
TAIG Books is the first later-version module, Version 1.1. It is not part of the Version 1.0 MVP approval core. It is the money and jobs spine: who owes Tee money, what job owes money, what bill or payment is coming, and profit per job.

## Planned Stub
Scheduler is a planned stub. The registry and `/api/modules/scheduler/summary` exist, showing non-completed demo jobs as planned holds. Real calendar, reminders, and visit scheduling arrive in Version 1.2 after core and Books direction proof.

## Planned Modules
CRM, Inventory / Parts, Documents / E-sign, and Marketing Follow-up are registered as planned. They have no live routes or views yet, so the umbrella shape is clear without pretending they are built.

## Registry
Code: `modules/registry.js`. API: `GET /api/modules`. Each module records id, name, version, status, kind, description, views, routes, and role permissions.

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
