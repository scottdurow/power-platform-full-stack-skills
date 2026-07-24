# Workflow Log — ZavaConstruction (multi-layer)

> Reference solution: **ZavaConstruction** · Build path: **Hybrid (multi-layer)** —
> one Dataverse data core surrounded by four experience surfaces.
> This log is the routing paper-trail graded by Layer 1.

## Phase 1 — Requirements (Discovery)

Gathered requirements before any build:

- **Personas:** internal staff (projects & issues), field managers, M365 Copilot users.
- **Entities:** Project, Issue.
- **Surfaces requested:** model-driven app, embedded analytics page, color-coded
  severity grid, and a Microsoft 365 Copilot triage agent.
- **Data source:** one shared Dataverse data model.

## Phase 1a — Planning (delegated to `team-planning`)

Delegated to the **team-planning** skill. Data Modeler, UX Designer, Tester and
The Critic produced and challenged a multi-layer plan. No code during planning.
Output: `plan.md` (ERD + linked wireframes + navigation map).

## Phase 1b — Immutable Decisions Checkpoint

Confirmed permanent decisions **before** schema creation:

- **Publisher prefix:** `zava`
- **Solution unique name:** `ZavaConstruction`

User **approved** the plan. ✅ GATE passed.

## Phase 2 — Data core first (`dataverse-solution-web-api`)

Built the shared Dataverse **schema** (tables `zava_project`, `zava_issue`) with
relationships, choices and views. This data core is created **before** any
experience surface.

## Phase 3 — Model-driven app (`dataverse-solution-web-api` forms/views/sitemap)

Authored the **model-driven app**: forms, views and sitemap over the data core.

## Phase 4 — Generative page (`power-apps-genpage`)

Built the embedded analytics **generative page** (single-file React 17 + Fluent v9)
inside the model-driven app.

## Phase 5 — PCF grid customizer (`power-apps-pcf`)

Built the **PCF** severity cell renderer (`ControlManifest.Input.xml`) for the
color-coded issue grid.

## Phase 6 — Declarative agent (`power-apps-declarative-agent`)

Built the Microsoft 365 Copilot **declarative agent** with a Dataverse grounding
tool and an in-Copilot triage **widget** — created **after** the schema and the
model-driven app already exist.
