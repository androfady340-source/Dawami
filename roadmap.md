# DAWAMI roadmap

## Phase 2 — Company & employee management (done)
- [x] Members, job titles, permissions, invitation codes, history, approvals — verified live

## Phase 3 — Attendance (GPS check-in / check-out)
- [x] Database: work locations, attendance records, secure check-in/out with distance check, permissions
- [x] Attendance page: check in/out, my records, daily records, work locations
- [x] Arabic RTL + English LTR strings, navigation item
- [x] Daily records show "Company owner" for the owner (role mapping in the page)
- [x] Re-check display fixes on screen (clock, mobile tabs/locations, Arabic message, no-check-out duration)

## Phase 4 — Shifts & leave
- [x] Shifts: times, work days, grace, employee assignments — page + server functions + tables
- [x] Leave backend: types, yearly balances, requests, approvals, cancellation — server functions + tables + wording
- [ ] Leave page: types, balances, my requests, approvals — not built, not in the menu
- [ ] Lateness: check-ins compared with the member's shift start and grace — nothing computes it yet
- [ ] Live checks for shifts and leave

## Phase 5 — Payroll, reports, dashboards, notifications
- [ ] Salaries, payroll settings, bonuses/deductions
- [ ] Payroll runs computed from attendance, absences, leave, lateness, overtime; payslips
- [ ] Monthly attendance report, dashboard figures, in-app notifications (table exists, no screen)
- [ ] Pages + tests + live checks

## Phase 6 — Subscriptions & platform owner
- [ ] Plans, company subscriptions (trial on creation), payment instructions
- [ ] Manual payment submission + verification, expiry handling, employee limits
- [ ] Platform owner panel (companies, subscriptions, payments, plans, instructions)
- [ ] Tables exist (plans, subscriptions, payments, platform settings); no screen yet
- [ ] Pages + tests + live checks

## Live checks
- [ ] Clearly named test company "QA Test" (user approved keeping it) — the database is empty after the remix, so no company exists yet
- [ ] Real attendance, shifts and leave checks once that company exists

## Final
- [ ] All tests, production build, regression check of Phases 1–3
