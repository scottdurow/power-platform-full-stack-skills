# Solution Architecture Modelling Skill v1.0

This package turns an AI-assisted solution plan into a canonical YAML planning contract for human review and coding-agent handoff.

It generates:

- a compiled `model.json` payload rendered by the interactive workbench viewer (React + React Flow)
- explicit stage-level RACI with a generated cross-scenario responsibility matrix
- a gap-led review dashboard for questions, assumptions, risks, decisions, contracts, evidence, and fitness
- curated Mermaid views with explicit stakeholder audiences and concerns
- prototype-linked storyboards and task-based usability test plans
- structured acceptance and verification plans
- provisionable Dataverse tables, columns, choices, relationships, and lifecycle models
- contracts and operation-level access rules
- source-located lint findings, exact-ID impact analysis, and reproducible hashed manifests
- a transparent ten-criterion structural usefulness assessment for human review and coding-agent handoff
- a RACI-linked deterministic versus probabilistic logic view with persistent purple-pink-blue AI glow

For new Power Platform designs, the skill uses Generative Pages, MCP Apps widgets, PCF controls, Code Apps, Power Pages, and the new Copilot Studio agent and Workflow experiences. Canvas Apps, Custom Pages, Power Fx, classic Agent Flows, and Power Automate are legacy-only and require a retirement exception.

The method deliberately separates model validity, review readiness, implementation readiness, and architecture fitness. A valid model does not claim that planned tests have passed.

## Build and register

This folder is the **shipped skill** — the self-contained CLI (`bin/solution-architecture.mjs`), docs, examples, schema, and the prebuilt model explorer (`viewer-dist.zip`). Copilot loads it in place from `SKILL.md`; nothing needs building to use it.

The buildable/testable **source** (TypeScript engine + React viewer + tests) lives in the repo-root `solution-architecture-modelling/` project. To rebuild and re-ship the dist into this skill:

```bash
cd ../../solution-architecture-modelling   # repo-root source project
npm install
npm run build:skill                         # build engine + viewer, then sync the dist here
```

## Validate and lint

```bash
node ./bin/solution-architecture.mjs validate ./examples/tenant-repairs/model
node ./bin/solution-architecture.mjs lint ./examples/tenant-repairs/model
node ./bin/solution-architecture.mjs assess ./examples/tenant-repairs/model
```

## Generate

```bash
node ./bin/solution-architecture.mjs generate ./examples/tenant-repairs/model \
  --out ./examples/tenant-repairs/generated
```

Generation writes `model.json` (the compiled payload) beside the Markdown, Mermaid, and diagram artifacts. Review it in the model explorer (see [Review in the model explorer](#review-in-the-model-explorer)).

## Example portfolio

Tenant Repairs is the complete baseline worked example. The other three examples form an executable complexity ladder:

| Role / level | Example | Distinct architecture pressure |
| ---: | --- | --- |
| Baseline | [Tenant Repairs](examples/tenant-repairs/README.md) | External identity, supervised triage, human approval, contractor unknown outcomes, safeguarding, data rights, and service recovery |
| 1 | [Community Grants](examples/community-grants/README.md) | Cross-organisation access, conflicts, finite-budget races, independent appeals, and finance reconciliation |
| 2 | [Pharmacovigilance](examples/pharmacovigilance/README.md) | Identifiable health data separation, immutable versions, medical signatures, reporting clocks, and regulator acknowledgement recovery |
| 3 | [Trade Finance](examples/trade-finance/README.md) | Legal-entity scope, restricted sanctions evidence, maker-checker authority, dual external effects, residency, and route-level recovery |

Portfolio tests require strict growth across the three-level ladder. All four examples must score 100/100 structurally, validate, generate transactionally, use modern Power Platform surfaces, and physically implement every modeled screen, action, state, route, and selector.

`usefulness-assessment.md` scores ten visible criteria. A structural score is not usability research evidence: the report remains `planned-not-observed` until representative task evidence is linked and verified.

## Review in the model explorer

The interactive review UI ships prebuilt as **`viewer-dist.zip`** — a static React + React Flow app (the **model explorer**) that renders any compiled `model.json` without a rebuild. **Unzip it first** (it ships compressed, ~1.4 MB vs ~12 MB extracted, and nothing reads it in place), then serve the extracted folder over HTTP — `fetch` is blocked on `file://`:

```bash
unzip -o ./viewer-dist.zip -d /tmp/model-explorer
# PowerShell: Expand-Archive ./viewer-dist.zip -DestinationPath $env:TEMP/model-explorer -Force
npx serve /tmp/model-explorer
# then open index.html?model=<url-to-model.json>, or drop a pack's model.json next to index.html
```

Extract to a scratch directory — don't unzip back into the skill folder, and stop the static server when you're done (it holds a file lock on the extracted folder).

It ships the four example models as built-in presets and can compile any model as a ZIP of its source folder — drag-and-drop or the **Open model ZIP** button — entirely in the browser, byte-for-byte faithful to the `generate` output. Imported models are cached with IndexedDB so they survive reloads; nothing is uploaded anywhere. Zip the folder so `model/model.yaml` and any referenced `profile.yaml` or `prototype.html` are included.

Start at Solution Overview, review gaps before diagrams, use keyboard and pointer navigation, inspect canonical artifacts and source links, walk storyboard failure/recovery frames, and test desktop/reduced/mobile layouts.

The viewer's build source is not in this skill — only the built `viewer-dist.zip` ships here. To rebuild it, use the repo-root `solution-architecture-modelling/` project (`npm run build:skill`).

Start with [`SKILL.md`](SKILL.md), [`docs/planning-readiness.md`](docs/planning-readiness.md), [`docs/implementation-handoff.md`](docs/implementation-handoff.md), and the [tenant repairs example](examples/tenant-repairs/README.md).

Reference guides include [`docs/model-contract.md`](docs/model-contract.md), [`docs/view-types.md`](docs/view-types.md), [`docs/dataverse-erd.md`](docs/dataverse-erd.md), and [`docs/linting.md`](docs/linting.md).
