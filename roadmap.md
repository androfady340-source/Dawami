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
- [x] Platform owner panel (companies, subscriptions, payments, plans, instructions)
- [x] Platform owner and company billing screens connected to plans, payments and platform settings
- [x] Owner dashboard: let the owner add and manage subscription packages and prices manually
- [x] Owner dashboard: save and display the public InstaPay transfer address (initial value: 01208744830)
- [x] Company billing: display plans and payment instructions, submit transfer details for review
- [x] Remove company and user data before setting up the owner: no auth accounts existed; deleted both remaining test companies and their linked records
- [ ] Register and grant platform-owner access to androfady340@gmail.com after that account signs up
- [ ] Owner account registration and live payment flow — waiting for androfady340@gmail.com to register and confirm the account

## Live checks
- [x] Test company "QA Test" was created and live-checked, then removed during the requested full reset
- [x] Leave type, request, approval and balance verified end-to-end in a temporary test workspace

## Final
- [ ] All tests, production build, regression check of Phases 1–3
