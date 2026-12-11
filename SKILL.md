---
name: ims-project
description: Context and rules for continuing the Insurance Management System (MEAN).
---
## Aim
Manage customers, policies, claims and premiums. Simple, readable, no over-engineering.
## Map
- backend/src: models.js (schemas), server.js (auth, dashboard, users, payment summary, CRUD, detail, reports)
- frontend/src: main.ts (routes, layout), app/core/api.ts (API url, token interceptor, guard, role()), app/features/
  - records.config.ts (module fields, display()), records.ts/.html (list + form), detail.ts/.html, users.ts, dashboard.ts, reports.ts, login.ts
- Customers list filters: `city` (matches the address text), `registeredFrom`, `registeredTo` on GET /api/customers; shown when a page has `filters: true` in records.config.ts.
- A new field goes in models.js and records.config.ts. A new module goes in `modules` (server.js) and `pages` (records.config.ts).
- Route order in server.js matters: specific routes (users, summary, reports) stay above `/api/:name`.
- Use `links(Model)` for populate; plain `populate('customer policy')` throws on models lacking those paths.
## Rules
Admin only: delete, approve/reject/settle claims, change a decided claim, manage users. Claim and payment customer comes from the policy. The UI hides admin buttons via role(), but the API is what enforces them.
## State
9 screens developed: Login, Dashboard, Customers, Policies, Claims, Premiums, Reports, Users, Detail. No unbuilt features left.
Features by pass: customer filters (city, registered from/to, Clear; `filters: true` in records.config.ts); premium search (policy number / customer name); dashboard activity feed; policy renewal history (`renewals` on Policy, recorded in `save()` when endDate moves forward); coverage-used on policy detail; total approved claims capped at coverage; styled dialogs (`core/dialog.ts`: `DialogService.confirm/prompt`, `<app-dialog />` in main.ts); "Find" box on linked dropdowns.
Verified: `npm test` in backend passes against a real MongoDB (2 tests in `backend/test/api.test.js`: record flow + filters, and roles/users/dashboard/reports); `ng build` passes. NOT verified: browser click-through, frontend unit tests, screenshots.
## How to run the tests (no MongoDB installed)
`mongod` can be had from conda-forge (`micromamba create -n m -c conda-forge mongodb`). Start mongod, the API (`node --env-file=.env src/server.js`) and `npm test` in ONE shell call; background processes die when a call ends.
## Next, in order
1. Click through every screen in a browser (README.md lists pending per screen).
2. Frontend unit tests, screenshots.
## Notes
- The UI reads role from the token, so a role change shows in menus after the next login (the API applies it at once). Use DialogService, never browser confirm()/prompt().
- A new claim stores "Submitted" as its first history entry, so history length = status changes + 1.
- `.env` values must not contain `#` (comment char for `--env-file`).
- `npm test` runs `node --test test/api.test.js`; `node --test test/` fails on Node 22.
- Update this file and README.md after each change.
