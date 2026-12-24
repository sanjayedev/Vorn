# VORN
An HR and employee management demo built with Svelte 5, SvelteKit, TypeScript, Tailwind CSS 4, Bits UI, shadcn-svelte and Lucide. Obsidian Editorial: charcoal surfaces and citron accents.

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

## Workspace
- **Overview** — live headcount, attendance, department summaries and recent employees.
- **Employees** — create, update, delete, search, filter, sort and paginate.
- **Departments** — create and edit departments; names propagate to employees, deletion is blocked while employees remain assigned.
- **Attendance** — select a date and mark present, remote, absent or on leave.
- **Leave requests** — submit requests, validate date ranges and overlaps, approve or reject.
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
