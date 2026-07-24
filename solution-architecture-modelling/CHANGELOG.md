# Changelog

## Unreleased

- **The shipped viewer is now a zip.** `npm run sync:skill` packs the built viewer into a single
  `viewer-dist.zip` (~1.4 MB) in the skill instead of copying the ~12 MB extracted tree. Vite emits
  content-hashed bundles, so every rebuild previously rewrote all 12 MB under new filenames into git
  history; one archive is far kinder to the repo. Entry timestamps are pinned to the ZIP epoch so an
  unchanged viewer produces a byte-identical archive and no spurious diff. **Unzip it to a scratch
  directory before serving** — see the skill's Phase 9. The source project still stages an
  unzipped `viewer-dist/` for local use.
- **Added a lightweight `compile` command.** `solution-architecture compile ./model --out ./model.json` emits only the compiled browser payload the model explorer loads — byte-identical to the `model.json` inside a full pack — without the diagrams, reports, or manifest. It is the fast path for handing the user a review link after a planning pass; reserve `generate` for the full committed evidence pack. `compile` refuses to write inside the model source folder.
- **Consolidated on the workbench viewer.** Removed the legacy self-contained HTML architecture browser, the `serve` and `snapshot` CLI commands, and the standalone `dist/architecture-studio.html` page. The one interactive viewer is now the React + React Flow **workbench** (`workbench/`), which loads models as built-in presets or via a client-side ZIP compile (using `dist/studio-bundle.mjs`, still byte-for-byte faithful to the Node engine and guarded by a payload-parity test). `generate` now emits `model.json` — the compiled payload — in each pack in place of `architecture-browser.html`; the diagram manifest drops `templateSha256`; and the layout engine is de-duplicated to a single copy owned by the workbench.
- **Distributable viewer + model loader.** `npm run build:viewer` stages `viewer-dist/`, a static build of the workbench that the installer ships when present. It renders any generated pack without a rebuild: on boot it loads a payload from a `?model=<url>` query parameter or a `model.json` placed next to `index.html`, and otherwise falls back to the built-in presets.
- Added hover **summary cards** in the architecture browser: hovering a data field, contract operation or parameter, form control, screen state or action, or any record reference shows a formatted detail card; the canonical artifact page now lists these as structured chips and tucks the raw model JSON behind a disclosure.
- Ported the entire engine from Python to **TypeScript/Node.js**. The CLI is now a self-contained bundle at `bin/solution-architecture.mjs`, compiled from `src/` with `npm run build`. Installation no longer needs Python, `pip`, or `requirements.txt` — only Node.js. Tests (`node --test`), the install script, and CI all run on Node. Command-line behaviour, generated output, and the model contract are unchanged.
- Replaced the implementation roadmap with a zoomable, nested-component **build map** in the architecture browser: implementation artifacts are mapped into their model components, and selecting a component opens its spec and reveals only the joins and data flows that touch it.
- Added mouse-wheel zoom (zoom-to-cursor) and drag-to-pan across every browser diagram, with a reset-view control and a shift-wheel horizontal pan.
- Tightened the browser prototype view: a compact filmstrip, a shorter top bar and view header, and a clearly labelled full-screen toggle.
- Made the `securityBoundary` view show **where identity changes between components**: each crossing is classified as establishing, changing, or carrying the effective identity, emphasised in both the Mermaid diagram (with `linkStyle`) and the interactive projection (with per-node boundary membership).
- Added an optional, additive **Dataverse security model**: `businessUnits`, `securityRoles` (per-table privilege depths), and `teams` (Entra ID group teams carrying business-unit-scoped roles), plus record ownership (`ownershipType`, `owningBusinessUnit`, `owningTeam`) on data schemas. Generation derives `security-model.md`/`security-model.json` — business-unit hierarchy, team-to-role-to-business-unit matrix, per-table privilege matrix, effective team access, and reconciliation findings — favouring modern business-unit security. Documented in [Dataverse security model](./docs/dataverse-security.md); a worked model ships in the tenant-repairs example.

## 1.1.0

- Made AI evaluation relevance explicit: referenced tests and fitness checks now name `evaluatedComponents` and typed `evaluationClaims`, while verified reference evidence must target the exact component and declare supported claims.
- Require every probabilistic or hybrid component's evaluation set to cover task quality and authority boundaries, preventing unrelated tests from satisfying AI assurance.
- Added typed `guards` relationships with output contract, enforcement data flow, control objective, and fail-closed action; guard declarations must exactly match deterministic controls on the guarded output path.
- Migrated all four examples to deterministic proposal-persistence gates and explicit AI/hybrid evaluation ownership.
- Bumped the planning schema/profile marker to `1.1-planning`. Existing AI-bearing `1.0-planning` models must add evaluation targets and claims plus relationship-backed guard topology before validation.

## 1.0.0

- Added explicit deterministic, probabilistic, and hybrid logic contracts for prompts, agents, classifications, AI Builder, Microsoft Foundry, and deterministic MCP rendering; added RACI-linked views, inventories, evaluation/guard validation, and a reserved purple-pink-blue probabilistic glow across browser views.
- Added three full-contract examples of increasing complexity: community grants, pharmacovigilance, and cross-border trade finance, with physical prototypes, exception/recovery storyboards, persona-valid usability studies, generated packs, and portfolio regression gates.
- Added a ten-criterion structural usefulness assessment and surfaced every counted review gap, stakeholder concern, and usability study in the architecture browser.
- Reworked storyboard review around a horizontal filmstrip, on-demand inspector, load-aware embedded prototype, and full-width expanded preview with tested viewport thresholds.
- Added a request-time live model browser and a standalone snapshot command, both using one browser renderer and canonical payload with visible model-hash provenance.
- Added first-class stage RACI validation, responsibility views, browser traceability, and generated cross-scenario matrix reports while keeping technology execution separate.
- Added a self-contained interactive architecture browser with guided tour, static/dynamic/UI views, clickable SVG traceability, source-aware inspector, embedded prototypes, search, annotations, export, and responsive layout.
- Added profile-enforced Power Platform technology policy: Generative Pages, MCP Apps widgets, PCF controls, Code Apps, Power Pages, and new Copilot Studio Workflows are preferred; Canvas Apps, Custom Pages, Power Fx, classic Agent Flows, and Power Automate require a typed legacy retirement exception.
- Migrated the tenant-repairs example from classic Agent Flows and Power Automate cloud flows to seven new Copilot Studio Workflows.
- Added complex safeguarding escalation, prolonged contractor outage recovery, and tenant data-rights scenarios with restricted data, accountability, prototype states, storyboards, and usability/security tests.
- Added four independent planning gates: model validity, review readiness, implementation readiness, and fitness status.
- Added stakeholders, concerns, view audiences, quality scenarios, fitness checks, threats/risks, evidence lifecycle, and governed decision/assumption lifecycle.
- Added stable acceptance-criterion IDs, verification plans, and one task-based usability test per storyboard.
- Added physical UI state IDs for default, loading, empty, validation, permission, failure, success, and recovery states.
- Added operation contracts, access rules, lifecycle state models, implementation artifacts, and dependency-ordered work items.
- Added provisionable Dataverse table/column metadata, stable numeric choice values, relationship schema/cascade behavior, source of truth, residency, and retention.
- Added Power Platform publisher, solution, environment variable, connection reference, quality gate, migration, import, and rollback settings.
- Added gap-led review, implementation, verification, and usability reports.
- Added exact-ID typed transitive impact analysis and safe impact output filenames.
- Added duplicate YAML-key rejection, nested-ID collision detection, generator-safe closed JSON Schema definitions, source-located SARIF, stale-output cleanup, and hashed portable manifests.
- Expanded regression coverage across planning readiness, generation, impact, UI traceability, Dataverse provisionability, and deployment settings.

## 0.4.0

- Added a required first-class `dataverseErd` view for Dataverse-backed solutions.
- Separated persistent Dataverse entities from transient message contracts in diagram generation.
- Added Dataverse logical names, ownership, primary-name fields, auditing, keys, choice sets, and explicit relationship joins.
- Added one-to-one table/schema mapping validation.
- Added validation for primary keys, alternate keys, foreign keys, relationship fields, cardinality, and field-type compatibility.
- Added complete ERD coverage checks.
- Added JSON Schema shape validation.
- Added `lint` with Markdown, JSON, and SARIF output plus optional strict mode.
- Added broader view-reference, requirement, decision, component-type, flow-stage, and unused-schema checks.
- Added generated lint reports and choice sets to the data dictionary.
- Clarified that lint proves internal consistency, not business truth.

## 0.3.0

- Reframed the skill around explicit AI planning intent, visual understanding, technology rationale, information design, and UI storyboard traceability.
- Added requirements, scope, assumptions, open questions, and stage-level requirement links.
- Separated human accountability from automated execution.
- Required one reasoned realization per scenario stage.
- Added entity and message schemas plus explicit data flows.
- Added prototype, screen, action, data-binding, and storyboard records.
- Added prototype ID validation against local HTML.
- Added plan summary, technology inventory, data dictionary, UI traceability, and stage traceability reports.
- Added Mermaid views for planning, technology traceability, data models, data flows, and storyboards.
- Removed single-item `realizations/` and `profile/` folders.
- Retained Mermaid as the only diagram notation.

## 0.2.0

- Replaced PlantUML with Mermaid.
- Changed filesystem hierarchy from semantic authority to human organization.
