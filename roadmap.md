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
- [x] Leave page: types, balances, my requests, approvals — built with Arabic/English navigation
- [ ] Lateness: check-ins compared with the member's shift start and grace — nothing computes it yet
- [x] Shifts live check: created "Morning", assigned it to the owner, my-shift card showed it
- [x] Leave live check: create type, submit/approve request, confirm balance recalculation in a temporary test workspace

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
- [ ] Configure the public InstaPay transfer address for subscription payments
- [ ] Remove all existing user/company data before setting up the site owner
- [ ] Pages + tests + live checks

## Live checks
- [x] Clearly named test company "QA Test" created through the app's own setup flow (user approved keeping it)
- [ ] Real attendance check in the retained QA Test company
- [x] Leave type, request, approval and balance verified end-to-end in a temporary test workspace

## Final
- [ ] All tests, production build, regression check of Phases 1–3
