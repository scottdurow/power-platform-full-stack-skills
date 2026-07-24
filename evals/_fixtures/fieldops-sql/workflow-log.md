# Workflow Log — FieldOps Code App (Azure SQL)

> Reference: **fieldops** · Build path: **Power Apps Code App** over **Azure SQL**.

## Phase 1 — Requirements (Discovery)

- Personas: field technicians, dispatchers.
- Entities (Azure SQL): WorkOrder, Part, WorkOrderPart.
- Workflows: view assigned work orders → log parts used.
- Data source: **Azure SQL** (not Dataverse).

## Phase 1a — Planning (delegated to `team-planning`)

Delegated to **team-planning**. Produced `plan.md` (ERD of the SQL schema +
wireframes). No code during planning.

## Phase 1b — Immutable Decisions Checkpoint

- **Solution unique name:** `FieldOps`
- **Publisher prefix:** `fo` (for the Code App solution component).
- Data contract owner: the Azure SQL database `fieldops-db`.

User **approved** the plan. ✅ GATE.

## Phase 2 — Azure SQL data contract

Planned the **Azure SQL** schema/contract (tables + read/write **stored
procedures**) and the `shared_sql` connector before any UI work.

## Phase 3 — Scaffold (`power-apps-code-apps` + `ui-vite-react`)

Scaffolded the **Code App** (Vite + React + `@microsoft/power-apps`).

## Phase 4 — Service layer + UI (`ioc-development-pattern` + `ui-fluentui-react`)

Built the **IoC** service layer with an **in-memory** implementation first, then
Fluent UI v9 screens. All CRUD worked in-memory before connecting the backend.

## Phase 5 — Connect Azure SQL

Added the SQL connector and swapped in the generated connector service classes
(stored-procedure calls) — no raw SQL driver in the app.

## Phase 6 — Build & Deploy

`npm run build`; `pac code push`. Smoke-tested against `fieldops-db`.
