# Workflow Log — TimeTracker Code App

> Reference solution: **TimeTracker** · Build path: **Power Apps Code App** over Dataverse.
> This log is the routing paper-trail graded by Layer 1.

## Phase 1 — Requirements (Discovery)

Gathered requirements with the user before writing any code:

- **Personas:** Employee (logs time), Manager (approves timesheets).
- **Entities:** Project, TimeEntry, Timesheet.
- **Workflows:** log time → submit weekly timesheet → manager approves/rejects.
- **Data source:** Dataverse.
- **Existing assets:** none — greenfield.

## Phase 1a — Planning (delegated to `team-planning`)

Delegated design to the **team-planning** skill. The Data Modeler, UX Designer,
Tester, and The Critic produced and challenged the plan. No code was written
during planning. Output: `plan.md` (with an ERD and linked wireframes).

## Phase 1b — Immutable Decisions Checkpoint

Captured and confirmed the permanent decisions **before** any schema work:

- **Publisher prefix:** `zt`
- **Solution unique name:** `TimeTracker`
- Table ownership: user-owned.

User **approved** the plan at this gate. ✅ GATE passed → implementation begins.

## Phase 2 — Data Schema (`dataverse-solution-web-api`)

Created the Dataverse schema (tables `zt_project`, `zt_timeentry`, `zt_timesheet`)
with relationships and choice columns. Schema verified.

## Phase 3 — Scaffold (`power-apps-code-apps` + `ui-vite-react`)

Scaffolded the **Code App** with **Vite + React + TypeScript** and the
`@microsoft/power-apps` SDK. `npm run build` passed.

## Phase 4 — Service layer + UI (`ioc-development-pattern` + `ui-fluentui-react`)

Built the **IoC** service layer with an **in-memory** implementation first, then
built every screen with Fluent UI v9 against the in-memory data. All CRUD flows
worked in-memory before any backend was connected.

## Phase 5 — Connect backend

Swapped the in-memory services for the Dataverse-backed services (generated
service classes). All entities connected and verified.

## Phase 6 — Build & Deploy

`npm run build` passed; deployed with `pac code push`. Smoke-tested live.
