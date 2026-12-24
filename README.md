# VORN
An explainable workforce planning and HR management demo built with Svelte 5, SvelteKit, TypeScript, Tailwind CSS 4, Bits UI, shadcn-svelte and Lucide. Obsidian Editorial: charcoal surfaces and citron accents.

## Run locally

Use a Node version compatible with Vite and SvelteKit (Node 24 recommended).
```sh
npm ci
npm run dev
```
Open the URL printed by Vite. After pulling changes on another machine, run `npm ci` to install the exact dependencies from the committed lockfile.

```sh
npm run check  # Svelte and TypeScript diagnostics
npm test       # Model validation and calculations
npm run build  # Production build
```

## What makes VORN different

**Coverage Lab** is a read-only scenario engine rather than another static analytics dashboard. It compares approved leave with a hypothetical scenario in which pending requests are included, visualizes daily team coverage over 7 or 14 days, and exposes the exact calculation behind each cell.

- The target is the minimum share of the current non-inactive roster, rounded up to a whole person.
- Approved and pending requests are deduplicated by person and date; rejected leave is excluded.
- Scenario controls change derived results without mutating records. The overview uses the same pure model.
- The model quantifies gaps and shortfalls, not employee performance. No LLM, AI key, or additional runtime dependency is required.

### Recruiter demo (about 60 seconds)

1. Open **Overview** and select **Explore scenario**.
2. Switch **Simulate all pending requests** off and on to see the baseline and hypothetical impact.
3. Click an amber cell to inspect roster, approved leave, pending leave and the target.
4. Change the minimum coverage target and date window. The matrix and totals recompute immediately.
5. Open **Leave requests** to review records, then return to the lab and see the impact of changes. The lab itself never approves or rejects anything.

This is a calendar-day headcount model, not a shift, capacity-hours or attendance forecast. It assumes the current roster is constant and does not model holidays, skills, working hours or actual attendance.

## Workspace
- **Overview** — live headcount, attendance, department summaries and recent employees.
- **Employees** — create, update, delete, search, filter, sort and paginate.
- **Departments** — create and edit departments; names propagate to employees, deletion is blocked while employees remain assigned.
- **Attendance** — select a date and mark present, remote, absent or on leave.
- **Leave requests** — submit requests, validate date ranges and overlaps, approve or reject.
- **Coverage Lab** — explainable team-day scenarios, coverage thresholds, selectable heatmap and calculation details.
- **Reports** — monthly attendance and leave metrics, current roster breakdown and CSV exports.
- **Settings** — workspace name, row count and confirmed demo reset.

## Architecture
```
src/
  lib/
    components/ui/         Generated, reusable shadcn-svelte components
    components/shared/     Product-level reusable components
    features/
      workspace/          Shell, sidebar, overview
      workforce/          Types, pure model functions, reactive class and context
      employees/          Directory, editor, status and row actions
      departments/
      attendance/
      leave/
      coverage/           Pure scenario model and reactive planning UI
      reports/
      settings/
  routes/(workspace)/     SvelteKit route entry points
tests/                     Pure model tests
docs/ASSESSMENTS.md         Guided assessment plan
```

The workspace layout creates one reactive `WorkforceState` instance and provides it through Svelte context. Feature components consume the same instance. Pure calculations and validation are separated from reactive state. Employee editor creation and editing share one form component. The layout hydrates versioned local browser storage after mounting and persists reactive changes.

## Demo scope and limitations
**Do not enter real employee data.** This is a single-browser demonstration, not a production HR system. No authentication, authorization, backend or synchronization is enabled. The sample dates are generated relative to the current day on initial load. Leave approvals and employment status are independent of daily attendance; reports count only marked attendance records, not expected working days. Deleting an employee removes that employee's related demo records. Local storage is neither secure nor backed up. Reset restores the initial samples.
A production deployment needs a dedicated Supabase project, authentication and role-based access, database constraints, RLS, audit trails, server-side validation, retention/privacy policies and migration tests. No existing Supabase project is modified.

## Learn by building
See [project assessments](docs/ASSESSMENTS.md) for comprehension questions, independent coding tasks and testing challenges based on the actual implemented features.
