# Workflow Log — Contoso Partner Portal (Power Pages)

> Reference: **contoso-portal** · Build path: **Power Pages code site** over Dataverse.

## Phase 1 — Requirements (Discovery)

- Personas: external partners (authenticated), Contoso staff.
- Entities: Project, SupportRequest.
- Workflows: partner signs in → browses own projects → submits support requests.
- Data source: Dataverse. Audience: external / authenticated partners.

## Phase 1a — Planning (delegated to `team-planning`)

Delegated to **team-planning**. Data Modeler, UX Designer, Tester and The Critic
produced and challenged the plan (`plan.md`, ERD + wireframes). No code yet.

## Phase 1b — Immutable Decisions Checkpoint

Confirmed **before** schema and site work:

- **Publisher prefix:** `zava`
- **Solution unique name:** `ContosoPartnerPortal`

The Critic flagged row-level security early: partners must only see their own
records. User **approved** the plan. ✅ GATE.

## Phase 2 — Data schema (`dataverse-solution-web-api`)

Created `zava_project`, `zava_supportrequest` with the partner (Contact) relationships.

## Phase 3 — Site scaffold (`power-pages` + `ui-vite-react`)

Scaffolded the **Power Pages** code site (React + Vite) from the template.

## Phase 4 — Access control (web roles + table permissions)

Defined a **web role** for authenticated partners and **table permissions**
scoped to the partner's own Contact/Account — no anonymous global access.

## Phase 5 — Data access (Web API)

Wired the pages to Dataverse through the Power Pages **Web API** (`/_api`), which
enforces the table permissions server-side. No secrets in the client.

## Phase 6 — Deploy

`pac pages upload-code-site`, then activate. Smoke-tested sign-in + record scoping.
