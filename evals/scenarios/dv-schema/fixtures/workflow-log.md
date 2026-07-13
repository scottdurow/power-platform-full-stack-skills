# Workflow Log — Zava Data Core (schema only)

> Reference: **dataverse-core** · Build path: **Dataverse schema only** (no UI surface).

## Phase 1 — Requirements (Discovery)

- Entities: Project, Issue.
- Needs: severity + status on Issue, a lookup Issue → Project, sensible naming.
- Data source: Dataverse. No app yet — schema deliverable only.

## Phase 1a — Planning (delegated to `team-planning`)

Delegated to **team-planning**; the Data Modeler produced the ERD in `plan.md`
and The Critic challenged naming, normalization, and choice-column design.

## Phase 1b — Immutable Decisions Checkpoint

- **Publisher prefix:** `zava`
- **Solution unique name:** `ZavaDataCore`

User **approved** the model. ✅ GATE.

## Phase 2 — Schema authoring (`dataverse-solution-web-api`)

Created `zava_project` and `zava_issue` (tables, columns, choices, the
Issue → Project lookup) via the Web API. Each table has a primary name column.

## Phase 3 — Data-model review (`dataverse-data-review`)

Ran the **dataverse-data-review** rules over the model before sign-off:
naming, normalization, data types, and evolvability all passed. No dangling
experience surface — this deliverable is the data core only.
