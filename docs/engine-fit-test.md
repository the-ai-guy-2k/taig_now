# Engine Fit Test — GLPI vs PocketBase vs Custom Core

Date: Dec 25, 2026. Target staging host profile: Drippy, 2 vCPU, 1.9 GiB RAM, existing production containers already running.

## GLPI
Strengths: mature ITSM objects, approvals, entities, assets, CMDB, API, webhooks.
Fights the MVP: PHP plus database stack is heavier on Drippy, small-shop request and approval objects would be bent into ITSM tickets, license and modification obligations need care, and the owner face would still need a custom TAIG NOW layer.
Verdict: not MVP engine. Revisit if asset, CMDB, incident, problem, and change depth become the product.

## PocketBase
Strengths: single executable, embedded SQLite, auth, REST API, realtime, file storage, light resource use.
Fights the MVP: pre-1.0 breaking-change caution, another admin surface and auth model to govern, and the approval, audit, partition, and decision-return rules still need custom code around it.
Verdict: credible later backend if persistence and realtime outgrow the custom core. It can slot in behind the same API contract.

## Custom lightweight core
Strengths: exact small-shop objects, full exact body approval, role guard, audit, decision API, no heavy dependencies, fits Drippy resources, license clean, security surface small and reviewable.
Fights the MVP: Tee and Tim own persistence, backups, auth hardening, and scaling work.
Verdict: pick for MVP. Prove the approval win first, then decide whether PocketBase or a database-backed core earns the next step.
