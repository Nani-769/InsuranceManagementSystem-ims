# Insurance Management System (MEAN)
**Aim:** help an insurance company manage customers, policies, claims and premium payments in one simple app.

## Run
Needs Node 20.6+ and MongoDB.
1. `cd backend && npm install && cp .env.example .env` (edit values) `&& npm start`
2. `cd frontend && npm install && npm start`, open http://localhost:4200
3. Log in with ADMIN_EMAIL / ADMIN_PASSWORD from `.env` (the first admin is created on first start).

## Roles
- **admin:** everything, plus delete, approve/reject/settle claims, and the Users screen.
- **staff:** add/edit customers, policies, claims (up to Under Review) and premiums. Cannot delete.

## Screens: 9 developed
**Verified (this pass, on a real MongoDB 4.x):** `npm test` in `backend` passes (2 tests: full customer/policy/claim/premium flow, and roles/users/dashboard/reports), and `ng build` compiles with no errors.
**NOT verified:** clicking through the screens in a real browser (no browser in the build sandbox), frontend unit tests, screenshots.

| # | Screen | Developed | API verified by test | Pending in this screen |
|---|---|---|---|---|
| 1 | Login | JWT login, field messages | yes (login, wrong password, no token = 401) | Browser click-through |
| 2 | Dashboard | 5 totals, 2 charts, recent claims, recent activity feed | yes (`/dashboard`) | Browser click-through |
| 3 | Customers | CRUD, search, paging, detail, filters (city, registered from/to, clear) | yes (create, filters, delete blocked while policies exist) | Browser click-through |
| 4 | Policies | CRUD, status filter, auto expiry, search by number/type/customer, renew, renewal history, coverage used | yes (create, renewal history) | Browser click-through |
| 5 | Claims | CRUD, status flow, quick approve/reject, per-claim and total-approved coverage check, history | yes (coverage rules, staff vs admin, rejection reason, history) | Browser click-through |
| 6 | Premiums | CRUD, mark as paid, totals, upcoming dues, receipt, search by policy number/customer | yes (paid, search, summary) | Browser click-through |
| 7 | Reports | CSV export, preview (first 50 rows) | yes (CSV and JSON preview) | Browser click-through |
| 8 | Users (admin) | List, add, delete, change role, reset password (masked input) | yes (validation, duplicate, own-account protection, staff gets 403) | Browser click-through |
| 9 | Record detail | Fields, related records, edit link, receipt | yes (`/:name/:id` with related records) | Browser click-through |

Also done: styled dialogs replace `confirm()`/`prompt()`; policy/customer dropdowns have a "Find" box so records beyond the first 500 can be chosen.

## Status summary
- Screens developed: **9 of 9**. Features still to build: **none** from the planned list.
- Backend behaviour is now test-verified. What is left on every screen is a manual click-through in a browser.

## Pending overall
1. Open http://localhost:4200 and click through each screen once (login, add/edit/delete, filters, claim approve/reject, reports download, users).
2. Frontend unit tests and screenshots.

## Gotchas
- In `.env`, do not use `#` in values: `node --env-file` treats it as a comment, so `ADMIN_PASSWORD=Abc#123` becomes `Abc`.
- `npm test` needs MongoDB and the API running, with `ADMIN_EMAIL` / `ADMIN_PASSWORD` set in the shell (same values as `.env`).
