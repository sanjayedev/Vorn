# VORN learning assessments

Read the stated files, then attempt each task without copying the implementation. Explain your choices, write the code, run checks, and demonstrate test cases. Keep experiments on a separate branch.

| Stage | Files to study | Interview-style coding task |
| --- | --- | --- |
| 1 — Components | PageHeading, MetricCard, EmployeeStatus | Rebuild a typed status component with a complete status-to-style mapping. |
| 2 — Derived state | EmployeeDirectory, workforce.model | Add a role filter without mutating source arrays. Reset pagination and cover an empty result. |
| 3 — Props and callbacks | EmployeeFormDialog, EmployeeActions | Implement a reusable editor receiving initial data and a typed save callback. Handle failure without closing. |
| 4 — Context + DI | workforce.context, workforce.svelte, workspace layout | Explain why a state instance belongs to a layout. Build a separate notification consumer. |
| 5 — Data integrity | workforce.model, workforce.svelte | Implement department reassignment logic and test deletion safeguards. |
| 6 — Date handling | AttendancePage, LeaveRequestsPage | Implement an inclusive date-range validator, and reject overlapping pending or approved requests. |
| 7 — Reports | ReportsPage, workforce.model | Add a report by department and defend the denominator. Test zero-record cases and CSV escaping. |
| 8 — Persistence | workforce.svelte, commands, database | Explain server-confirmed mutations and transactional persistence. Add a preference and a test. |
| 9 — UI libraries | components/ui, EmployeeActions | Build a keyboard-accessible action menu using generated primitives and typed callbacks. |
| 10 — Backend design | WorkforceData, all model rules | Design Supabase tables, foreign keys, auth and RLS for an organization. Do not connect real HR data to the demo. |
| 11 — Scenario modelling | coverage.model, CoverageLab, coverage tests | Rebuild a team-day coverage calculator. Explain overlapping absence deduplication, why simulation must not mutate the roster, and why additional gap-days differ from a deeper existing shortfall. |
| 12 — Authentication and authorization | hooks.server, login, employee, accounts, database, access tests | Explain session hashing and ownership checks. Prove an employee cannot mutate an admin record or read data belonging to another employee. |

## Review rubric
- Correctness: behavior and edge cases (40%)
- Understanding: explain inputs, state, output and dependencies (25%)
- Maintainability: types, responsibilities, naming and reuse (20%)
- Verification: tests, accessibility and error states (15%)

Final challenge: start a separate branch, rebuild the employee workflow from a blank feature folder, and present a five-minute architecture walkthrough. Compare your implementation against VORN only after the first attempt.

## Interview prototype challenge: leave decisions
- Explain how `previewLeaveImpact` differs from the all-pending scenario. Trace its inputs to the team-day output; test overlapping approved and pending leave by hand.
- Implement a status filter and accessible keyboard navigation for the decision history without modifying the command API.
- Explain why a failed decision must not create an event, and write a regression test for rejected requests and employee access.
- Explain why the demo launcher uses a new temporary database rather than deleting existing local data.

## Attendance interview challenge
- Explain why employee identity, UTC timestamps and transition checks belong to the server, not browser state.
- Trace a check-in through a SvelteKit form action, command handler and SQLite transaction; write a test for a duplicate check-in.
- Explain why the workspace date is computed in IST, and how an overnight check-out remains tied to the original date.
- Extend the pure duration model for multiple work intervals, preserving old records and avoiding overlap.
- Explain why a correction form includes its original record snapshot, and identify what happens if the employee checks out while the admin is editing.
