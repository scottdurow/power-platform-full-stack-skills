---
name: solution-architecture-modelling
description: Create, critique, validate, visualize, and hand off one canonical solution-architecture model for Microsoft Power Platform and Dataverse solutions. Produces a reviewable YAML contract — stage-level RACI, curated Mermaid views, a linked prototype with usability storyboards, external-system contracts, lifecycle states, AI governance (deterministic vs probabilistic logic with fail-closed guards), a Dataverse ERD, a business-domain security model, exact-ID impact analysis, and an interactive model explorer. Use it to model a new solution before build, review or critique a design, assess implementation readiness, or produce a traceable review pack for coding-agent handoff. Triggers on "solution architecture", "architecture model", "model the solution", "architecture review", "review my architecture", "critique this design", "solution blueprint", "RACI", "security boundaries", "AI governance", "agent guardrails", "Dataverse ERD", "implementation readiness", "impact analysis", "model explorer", "review pack".
user-invocable: true
---

# Solution Architecture Modelling

Create one canonical, reviewable architecture model that serves human reviewers and coding agents without asking either to reverse-engineer prose. The YAML model is canonical; diagrams, reports, browser views, and manifests are generated evidence.

Use this skill to create a new plan, critique an existing plan, assess implementation readiness, model a change to an existing solution, or generate a traceable review pack.

## Working with the other skills

This skill is the architecture-modelling and review layer of the Power Platform skill set. It produces the canonical model and review pack; it does not build the solution.

- **Persist progress with [`workflow-state`](../workflow-state/SKILL.md).** Modelling and review span multiple phases, so create `.copilot/state/<workflow>.json` before the first step and keep it synchronized with `manage_todo_list` on every phase and step transition. Read state first on resume; never restart from scratch when a state file exists.
- **Plan first, then model.** Use [`team-planning`](../team-planning/SKILL.md) to run multi-agent planning of a new solution, then use this skill to turn the agreed plan into a validated architecture contract.
- **Hand the validated model to the build skills.** Dataverse schema goes to [`dataverse-solution-web-api`](../dataverse-solution-web-api/SKILL.md); experiences and automation go to [`power-apps-code-apps`](../power-apps-code-apps/SKILL.md), [`power-apps-genpage`](../power-apps-genpage/SKILL.md), [`power-apps-pcf`](../power-apps-pcf/SKILL.md), [`power-pages`](../power-pages/SKILL.md), and [`power-apps-declarative-agent`](../power-apps-declarative-agent/SKILL.md); deployment and ALM go to [`powerplatform-alm`](../powerplatform-alm/SKILL.md). A coding agent builds only what the model declares.

## One canonical model, shared across agents

Planning is a team activity, but there is exactly **one** canonical model per solution. When several agents plan together (Consultant orchestrating Data Modeler, UX Designer, Solution Architect, Tester, The Critic, ALM Engineer), each contributes its slice to the **same** model folder instead of authoring a private design:

- **Data Modeler** → `model/data/**` (entities, choices, flows) and the Dataverse ERD.
- **UX Designer** → `model/ui/**` and `prototype.html` (screens, storyboards, states).
- **Solution Architect** → `model/architecture/**` (components, relationships, decisions, integrations, deployment).
- **Tester** → `model/governance/test-cases.yaml` and each storyboard's usability study.
- **The Critic** → challenges assumptions, risks, and open questions in `model/governance/**` and `model/purpose/**`.
- **ALM Engineer** → `model/architecture/deployment-settings.yaml` and the deployment view.

The orchestrator owns the model folder, merges each agent's slice, re-runs `validate` / `lint` / `assess` after every merge, and resolves conflicts. Point the shared [`workflow-state`](../workflow-state/SKILL.md) file at the model path so any agent can resume mid-model.

**Give the user a model-explorer link.** After a planning pass, emit the compiled `model.json` and hand the user a link to open it in the viewer (Phase 9) so they can review the diagrams, RACI, prototype, security, and AI-governance before implementation begins. For just the review link, `compile` (Phase 8) is the fast path — it emits only `model.json`; run the full `generate` when you also want the committed diagram/report pack. Do not present a plan as prose alone — the model explorer is the review surface.

## Incremental changes to an existing model

When changing a solution that already has a model, treat the model as the source of truth, not an afterthought:

1. **Consider the model first.** Read the current model and run exact-ID `impact` (Phase 10) before touching shared records to see the blast radius.
2. **Update the model, then build.** Apply the change to the canonical YAML, re-run `validate` / `lint` / `assess`, and `compile` a fresh `model.json` (or `generate` a full pack if you also need updated diagrams/reports). The build skills implement only what the updated model declares.
3. **Point the user at what changed.** Re-open the model explorer on the new pack and summarize the diff (new/changed entities, screens, flows, decisions, risks) so the user can review the change before it ships.

## Non-negotiable outcomes

A completed model makes these concerns explicit:

1. Intent: problem, objectives, scope, requirements, assumptions, open questions, and success measures.
2. Accountability: actors and stage-level RACI, separate from the systems that perform work.
3. Architecture: components, relationships, technology purpose, decisions, integrations, deployment, and operations.
4. Information: persistent entities, messages, significant fields, keys, choices, relationships, classification, and movement.
5. Interaction: a physical prototype with stable screen, action, state, route, and selector contracts plus scenario storyboards.
6. Safety and fitness: risks, quality scenarios, evidence, contracts, authorization, lifecycle state, recovery, and tests.
7. AI governance: deterministic, probabilistic, and hybrid logic; prompt/model identity; evaluation evidence; deterministic guards; prohibited uses; and human ownership.
8. Security: business-domain access scopes — business units, roles, teams, per-table privilege depths, and record ownership — from which the Dataverse security implementation is derived. Security is not optional.

A component inventory, an untraceable diagram, or a prototype disconnected from the model does not satisfy the skill.

## Start here

1. Read [authoring rules](./docs/authoring-rules.md).
2. For a new model, inspect the [semantic layout](./docs/semantic-layout.md), [model contract](./docs/model-contract.md), and the closest example under [`./examples`](./examples/README.md).
3. For a review, read [planning readiness](./docs/planning-readiness.md) before inspecting diagrams.
4. For Dataverse, read [Dataverse ERD contract](./docs/dataverse-erd.md).
5. For the coding-agent implementation boundary and change impact, read [implementation handoff](./docs/implementation-handoff.md).
6. For view selection, read [view types](./docs/view-types.md).
7. For Dataverse security scopes and derivation, read [Dataverse security model](./docs/dataverse-security.md).

Load references as needed; do not copy every optional record or view merely to increase counts.

## Authoring workflow

Work through these phases in order. Track progress in the shared [`workflow-state`](../workflow-state/SKILL.md) file and `manage_todo_list`, syncing on every phase transition so a context reset can resume mid-model.

### 1. Establish the review boundary

Capture the problem, objectives, in/out scope, constraints, success measures, stakeholders, concerns, assumptions, and open questions before selecting products.

Ask for clarification only when a choice is costly, irreversible, security-sensitive, or impossible to represent honestly. Otherwise choose the repository's established pattern and keep uncertain facts explicit.

### 2. Create the canonical model

Use a folder rooted at `model.yaml`; split related collections into purposeful YAML files. Do not create single-file leaf folders. Declare semantic hierarchy with nested `components` or `parent`, not filesystem depth.

For a new model, copy the closest example's structure only. Replace domain semantics, IDs, requirements, decisions, contracts, tests, and prototype content; never retain example claims as invented facts.

The model's `profile.yaml` declares its own planning-readiness requirements. Align them with the outcomes above: require a security model, and do not require implementation artifacts, work items, or deployment settings.

Every scenario stage must declare:

- business outcome
- one or more responsible actors
- exactly one accountable actor
- explicit consulted and informed actor lists, including `[]` when none
- actors/components in `performedBy`
- direct requirement references
- exactly one reasoned realization

RACI contains human or business actors. Automation may appear in `performedBy`, never as accountable merely because it executes the work.

### 3. Model high-risk details explicitly

- Consequential writes go through governed operations, not direct UI-to-table writes.
- External operations declare provider, consumers, version/status, schemas, errors, timeout, retry, authentication, idempotency/reconciliation, evidence, and assumptions.
- Safety- or trust-relevant entities use lifecycle states and guarded transitions.
- Dataverse entities use provisionable metadata and explicit joins; see [Dataverse ERD contract](./docs/dataverse-erd.md).
- Model business-domain security scopes — business units, Entra ID group teams carrying business-unit-scoped roles, per-table privilege depths, and record ownership — so the Dataverse security implementation is derived. Security is required, not optional; see [Dataverse security model](./docs/dataverse-security.md).
- Unverified claims remain assumptions with owner, due date, validation method, fallback, and affected records.
- Accepted decisions cannot depend on unresolved assumptions affecting their targets.

### 4. Govern AI and probabilistic logic

Prompt, agent, classification, extraction, generation, AI Builder, and Foundry behavior is probabilistic or hybrid even when output is schema-constrained.

Each probabilistic/hybrid component declares prompt/model references, evaluation references, deterministic guard components, human-review policy, prohibited consequential uses, and an output contract. Referenced tests and fitness checks identify the exact `evaluatedComponents` and `evaluationClaims`; their combined claims must include task quality and authority boundary. Reference evidence must be verified, target the exact component, and declare equivalent claims.

Every declared guard has exactly one matching typed `guards` relationship from a deterministic component to the guarded component. Its guard claim names the same output contract, the enforcing data flow, a control objective, and a fail-closed action. That flow must contain the guard, guarded component, and output schema. Scenario proximity or a review UI alone is not enforcement.

Keep AI proposals separate from accountable decisions and persistence. Include every logic component and guard in one required `logicDeterminism` view with stage RACI.

### 5. Build the physical interaction contract

Prototype elements use unique stable IDs:

```html
<section data-screen-id="screen-review-request">
  <div data-state-id="state-review-ready"></div>
  <button data-action-id="action-approve-request">Approve</button>
</section>
```

**Build the prototype to real clickable-wireframe quality — the stable IDs go *on top* of a complete screen, not instead of one.** The `prototype.html` is what the user reviews in the model explorer's storyboard, so hold it to the same bar as the [`ui-wireframes`](../ui-wireframes/SKILL.md) skill's clickable HTML: every screen is a complete, legible layout (header, navigation, main content, primary actions) with realistic sample data — not an empty stub or a bare `<section>` of markers. Each `data-state-id` renders a *visibly distinct* state (loading, empty, error, success, recovery). The single file must be navigable on its own — clicking an action moves between the relevant screens/states. A marker-tagged skeleton passes validation but fails review; that thinness is exactly what a reviewer sees in the storyboard.

Model each screen's route, selector, component, actors, bindings, actions, and relevant default/loading/empty/error/permission/success/recovery states. Routes and selectors must resolve to physical elements.

Every scenario stage appears in a storyboard. A cross-stage action must declare whether it is an `attempt` or `handoff` and explain why. Every storyboard has a persona-valid, task-based usability test. Generated tasks are a research plan, not observed evidence.

### 6. Curate review views

Use Mermaid only. Select the smallest set of views that answers stakeholder concerns; see [view types](./docs/view-types.md). Every view declares `purpose`, `audiences`, and `concerns`.

Required planning profiles normally include plan traceability, whole-solution overview, RACI/capability responsibility, data/security views, scenario storyboards, and logic determinism when logic exists.

### 7. Validate continuously

Run focused validation after each substantive model slice:

```bash
node ./bin/solution-architecture.mjs validate ./path/to/model
node ./bin/solution-architecture.mjs lint ./path/to/model
node ./bin/solution-architecture.mjs assess ./path/to/model
```

Validation proves shape, references, mappings, declared rule coverage, and generation safety. It does not prove business truth, external-provider behavior, usability, or production fitness. Keep those as warnings, evidence states, and review gates.

Read [linting](./docs/linting.md) for severity, strict mode, SARIF, and built-in versus human-review rule implementations.

### 8. Compile a review payload, or generate the full pack

For a review link you only need the compiled `model.json` payload the model explorer loads. `compile` emits just that one file (byte-identical to the `model.json` inside a full pack) and is the fast path after a planning pass:

```bash
node ./bin/solution-architecture.mjs compile ./path/to/model --out ./path/to/model.json
```

Run the full `generate` when you also want the committed evidence pack — curated Mermaid diagrams, Markdown reports, and a hash manifest — for repo/PR review outside the viewer:

```bash
node ./bin/solution-architecture.mjs generate ./path/to/model --out ./path/to/generated
```

Never overlap output with canonical source (`compile` refuses to write inside the model folder). Generation stages a complete pack and swaps it only after success. The manifest certifies only files emitted by that run; supplemental impact/SARIF reports are preserved but not silently certified.

The manifest records canonical model, profile, prototype, browser revision, combined generation-input, and per-file SHA-256 hashes.

### 9. Review in the model explorer (viewer)

Both `compile` and `generate` emit `model.json` — the compiled payload the viewer renders (the model plus precomputed views; the standalone Markdown, Mermaid, and diagram artifacts are for repo/PR review, not the viewer). Review it in the **model explorer**: this skill ships a prebuilt static viewer as **`./viewer-dist.zip`** (React + React Flow).

**Unzip it before serving** — the archive ships compressed (~1.4 MB instead of ~12 MB of content-hashed bundles) and nothing reads it in place. Extract once to a working directory outside the skill, then serve that:

```bash
# 1. unzip (any one of these)
unzip -o ./viewer-dist.zip -d /tmp/model-explorer                  # macOS/Linux
#  PowerShell: Expand-Archive ./viewer-dist.zip -DestinationPath $env:TEMP/model-explorer -Force
#  Node:       node -e "require('fs').cpSync(...)"  # or any unzip utility

# 2. serve it (fetch is blocked on file://, so HTTP is required)
npx serve /tmp/model-explorer      # or any static host: python -m http.server, IIS, nginx

# 3. open one of:
#   http://localhost:3000/?model=<url-or-relative-path-to-model.json>
#   or copy the pack's model.json next to the extracted index.html and open index.html
```

Extract to a scratch/working directory — **do not unzip back into the skill folder**, and never copy a `model.json` into it; the skill ships the archive only, and stray files there are pollution. Stop the static server when the review is done (a running server holds a file lock on the extracted folder).

**Hand the user this URL** so they can review the diagrams, traceability, prototype storyboards, RACI, security, and AI-governance views. With no external model the viewer opens the four built-in example presets and can compile a model ZIP entirely in the browser, byte-for-byte faithful to the Node engine. Start at Solution Overview. Review gaps before diagrams, use keyboard and pointer navigation, inspect canonical artifacts and source links, walk storyboard failure/recovery frames, and test desktop/reduced/mobile layouts.

The viewer's build/test **source is not in this skill** — only the built `viewer-dist.zip` ships here. The React workbench and TypeScript engine live in the repo-root **`solution-architecture-modelling/`** project. To change or rebuild the viewer, work there and re-ship the dist (see [Package commands](#package-commands)).

### 10. Gate implementation and analyze impact

Review the [implementation boundary](./docs/implementation-handoff.md). Coding agents may build only declared metadata, contracts, transitions, and tests. Stop rather than invent permanent names, option values, ownership, provider operations, identity modes, retention, retry semantics, or unresolved policy.

Use exact-ID impact analysis before changing shared architecture records:

```bash
node ./bin/solution-architecture.mjs impact ./path/to/model record-id --out ./impact
```

## Required gates

Keep these independent:

1. Model validity: shape, global IDs, references, physical UI contracts, and generation pass.
2. Review readiness: concerns, alternatives, RACI, risks, assumptions, prototypes, and evidence gaps support a human decision.
3. Implementation readiness: contracts, authorization, security scopes, and lifecycle state prevent guessing.
4. Fitness status: current verified evidence meets measurable thresholds in the intended environment.

A structural usefulness score of 100 means no declared structural gap. It does not mean usability or architecture fitness has been observed.

## Power Platform policy

For new designs prefer Generative Pages, MCP Apps widgets, PCF controls, Power Apps Code Apps, Power Pages code sites, and current Copilot Studio agents/Workflows.

Do not introduce Canvas Apps, Custom Pages, Power Fx, classic Agent Flows, or Power Automate cloud flows. A real existing dependency requires a `legacyException` with owner, replacement, retirement plan/date, affected components, and approved/temporary status.

## Completion checklist

- Validation and normal lint have zero errors.
- Every scenario stage has complete actor-only RACI and exactly one realization.
- Every technology has purpose and decision/requirement/stage trace.
- Dataverse entities, joins, choices, lifecycle, and security scopes are provisionable.
- External contracts, unknown outcomes, authorization denials, and recovery are explicit.
- AI evaluations, guards, prohibited uses, and accountable decisions are traceable.
- Physical prototype IDs/routes/selectors are unique and match model records.
- Every storyboard has a persona-valid usability study, including meaningful failure/recovery paths.
- Generated manifests are hash-clean and output paths do not overlap source.
- Browser checks pass with real interactions at desktop, reduced, and mobile widths.
- Unresolved assumptions, open risks, provisional contracts, and planned usability/fitness evidence remain visibly unresolved.

## Package commands

The buildable, testable source (TypeScript engine + React viewer + tests) lives in the repo-root **`solution-architecture-modelling/`** project, **not** in this skill. This skill ships only the runtime dist: the self-contained CLI (`bin/solution-architecture.mjs`), the schema, docs, examples, and the prebuilt viewer (`viewer-dist.zip`). To run the full package gate or rebuild and re-ship the dist:

```bash
cd solution-architecture-modelling      # repo-root source project
npm install
npm test                                # engine + workbench tests
npm run assess:portfolio
npm run generate:portfolio
npm run build:skill                     # rebuild CLI + viewer, then sync the dist into this skill
```
