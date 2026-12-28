# VORN — Workforce operations and planning

A role-based workforce management application with explainable staffing scenarios. Built with Svelte 5, SvelteKit, TypeScript, Tailwind 4, Bits UI, shadcn-svelte, Lucide and a server-side SQLite data store. Obsidian Editorial: charcoal surfaces and citron accents.

## Interview demo (Node 24 LTS)

```sh
npm ci
npm run demo
```

Open the printed Vite URL. You will be redirected to **Sign in**. The demo command starts a fresh, temporary SQLite workspace on the loopback interface, discarded when the server stops normally. Existing local databases are never reset. For ongoing local development, use `npm run dev` instead. Click Admin or Employee to prefill the appropriate sample login, then sign in.

| Role | Demo email | Demo password |
| --- | --- | --- |
| Administrator | admin@vorn.test | VornDemo123! |
| Employee | arun@vorn.test | VornDemo123! |

These are deliberately public sample credentials, **never for real data or an internet-facing production workspace**. The regular development database is saved locally as `data/demo.sqlite`. It is not browser-local storage. Old browser-only demo records are not automatically imported.

## Two access levels

- **Administrator**: overview, employee and department CRUD, attendance, leave decisions, Coverage Lab, reports/CSV, settings, and accounts. Create an employee record first, then use Accounts to provision that employee's login. Revoking an account ends its sessions. Deleting an employee removes their account and related records; deactivation blocks sign-in.
- **Employee**: own profile, self-service check-in/check-out, attendance history and correction requests, submit leave and withdraw pending requests. They cannot access administrative routes or other employees' records, nor approve leave.
- **Account**: authenticated password change, which revokes all existing sessions; sign out is available in both workspaces.

Authorization is enforced at the server hook, route actions, and command boundary. The role and employee link come from the session's database account, never from request body fields. The shared workforce client state sends commands; the server validates and commits each command before sending an authorized view back to the browser. Administrator and employee views refresh periodically and when focused.

## Employee time clock
- Sign in as Arun, press **Check in**, then **Check out**. The server derives the employee from the authenticated session and records UTC timestamps; repeated punches and manual client timestamps are rejected.
- Attendance dates and time displays use the prototype's fixed workspace timezone, **Asia/Kolkata (IST)**. A shift that crosses midnight belongs to the check-in date. Only one interval per employee per day is supported; open intervals must be closed before a new check-in.
- Admin Attendance shows actual punch times, elapsed duration, and a correction inbox. The employee can request a correction for a past or current day. Admin can correct times/status and resolve the request together, or dismiss it. A stale correction form cannot overwrite a newer punch.
- Existing status-only records remain valid. No invented times, location monitoring, biometrics, break deductions, payroll calculations or proof of physical presence. CSV records contain UTC punches and completed elapsed minutes.

## Signature feature: Coverage Lab

Compare approved leave with a hypothetical pending-request scenario, visualize seven or fourteen calendar days of planned coverage, and inspect calculations behind individual cells. Targets are rounded up to a whole person; overlaps count once per person/date; rejected leave is excluded. This is a read-only scenario, not a forecast of attendance, work hours, schedules, holidays, skills, or productivity. It never approves/rejects requests automatically.

### Three-minute recruiter demo
1. Sign in as admin and open Coverage Lab. Toggle pending requests and adjust the target to explore the staffing trade-off.
2. Open Leave requests and choose **Review impact** on a pending request. Compare approved-only coverage against the same roster with just that request included. Explain headcount targets, overlap handling, and why this is advisory rather than automatic approval.
3. Make a decision, then inspect **Decision history**. The request change and history event are committed together; failed transitions write neither.
4. Sign out and sign in as employee. Submit a future-dated request and demonstrate that admin URLs redirect back to the employee portal. Sign back in as admin, review and decide that request, then return to the employee view.

The review previews up to 31 calendar days of a single request. The administrator-only timeline shows the latest 50 actual submission, approval, rejection and withdrawal events, without reasons, credentials or session tokens. It records roles, not named actors; it is not a complete compliance audit system.

**Interview talking points:** explain the pure coverage model, derived UI state, context injection, handling of overlapping requests, server-side ownership checks, and atomic persistence. See [practice tasks](docs/ASSESSMENTS.md).

## Architecture

```
src/lib/components/ui/           Generated UI primitives
src/lib/features/                Feature-based Svelte components and pure models
src/lib/server/commands.ts       Command validation and role-scoped projections
src/lib/server/database.ts       SQLite, transactional mutations, accounts, sessions
src/hooks.server.ts              Session resolution and route authorization
src/routes/login/                Sign-in action and page
src/routes/(workspace)/          Administrator-only workspace
src/routes/employee/             Employee-only portal
src/routes/account/              Password change
src/routes/api/workforce/        Role-scoped read and validated command endpoints
tests/                           Model, access and HTTP smoke tests
docs/ASSESSMENTS.md              Learning plan
```

## Test and build

```sh
npm run check
npm test
npm run build
node tests/http-smoke.mjs
```

The HTTP smoke suite builds an isolated temporary database, exercises login, protected pages, role/ownership restrictions, cross-origin protection, leave approval, provisioning, password change and session revocation, and deletes its temporary data. Alternatively run `npm run test:http` to build and test in one step.

## Non-demo deployment

This is a Node server, not a static site. For a private non-demo instance, copy `.env.example` to `.env`, set your own initial administrator email and strong unique password (12–128 characters), and configure the real public HTTPS origin. Do not publish your .env or database. On a host with a persistent local disk:

```sh
npm run build
node --env-file=.env build
```

After initial boot, the bootstrap credentials can be removed from the environment; subsequent sign-ins use the database. Keep the DB file and directory private and back it up securely. Demo and non-demo storage are separate and cannot be reopened under the opposite mode. The production server requires a persistent volume, one Node instance, HTTPS, and appropriate proxy address/origin configuration. Deploys using ephemeral serverless disk are not suitable for this database.

## Limitations and next steps

This is a functional role-separated prototype intended for development and portfolio demonstration. It uses the Node 24 SQLite API and a transactional workforce document, an account table, and hashed, expiring sessions. It is **not a certified production HR system**. Do not enter confidential HR data until the deployment has had security review, monitoring, recovery/backups, account recovery, MFA, comprehensive actor-attributed audit logging, retention/privacy review, and load testing. Public demo credentials never initialize a non-demo workspace. No dedicated Supabase VORN project was available; the local backend deliberately avoids modifying the separate EVO database and does not incur cloud charges. A dedicated Supabase database/auth integration and migration remain a separate step.

## Learn by building

See [project assessments](docs/ASSESSMENTS.md) for comprehension questions, independent coding tasks and testing challenges based on the real implementation.
