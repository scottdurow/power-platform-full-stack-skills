# Workflow Log — TimeTracker Leave Request (existing-solution reuse)

> Reference: **timetracker** · Stress: add a feature to the EXISTING solution.

## Phase 1 — Requirements (Discovery)

- Add a leave-request feature to the existing TimeTracker Code App.
- Employees submit leave; managers approve — same app, same data core.

## Phase 1a — Planning (delegated to `team-planning`)

Delegated to **team-planning** to design the new `zt_leaverequest` table and the
new screens against the existing app (`plan.md`, ERD + wireframes).

## Phase 1b — Immutable Decisions Checkpoint

- **Reuse the existing** TimeTracker solution and the **existing** `zt`
  publisher prefix. No new solution. The new table is added to the existing
  solution.

The Critic confirmed we must not fork a second solution or prefix. User
**approved**. ✅ GATE.

## Phase 2 — Schema (extend existing)

Added `zt_leaverequest` to the **existing** solution via the Web API (reusing the
`zt` prefix).

## Phase 3 — Feature build (`power-apps-code-apps` + IoC)

Added the leave-request screens to the existing Code App with an IoC service
(in-memory first), then connected the Dataverse-backed service.

## Phase 4 — Deploy

`pac code push` to the same environment. Smoke-tested.
