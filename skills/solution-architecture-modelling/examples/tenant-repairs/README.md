# Tenant Repairs Service Solution Architecture v1.0

This example demonstrates the solution-architecture-modelling skill as a planning contract rather than a diagram generator.

The canonical YAML makes eight things explicit:

1. what the planning agent designed, including scope, requirements, assumptions, decisions, scenarios, and accountable roles
2. how the design can be understood through curated Mermaid views
3. which technology is used at each scenario stage and the reason for choosing it
4. which Dataverse tables, message schemas, choice sets, and data flows exist
5. which prototype screens and actions represent each scenario stage
6. which stakeholders and concerns determine review completeness
7. which quality scenarios, risks, tests, and evidence determine readiness and fitness
8. which contracts, access rules, state transitions, artifacts, and ordered work constrain implementation
9. how reviewers can click through static, dynamic, and UI/prototype views in one source-aware architecture browser

## Model status

- Requirements: 12
- Components: 59
- Relationships: 78
- Dataverse entity schemas: 12
- Message schemas: 4
- Choice sets: 17
- Explicit data flows: 25
- Prototype screens: 12
- Scenario storyboards: 6
- Stable acceptance criteria: 31
- Task-based usability tests: 6
- Quality scenarios / fitness checks: 9 / 9
- Risks: 8
- Contracts: 4
- Implementation artifacts / ordered work items: 13 / 8
- Curated view definitions: 14
- Validation errors: 0
- Lint warnings: 3 explicit assumptions and 2 open high-impact risks

## Source layout

```text
model/
  model.yaml
  profile.yaml
  realizations.yaml
  purpose/
    requirements.yaml
    capabilities.yaml
    journeys.yaml
    triggers.yaml
    scenarios/
      scenario-submit-repair.yaml
      scenario-approve-emergency.yaml
      scenario-dispatch-standard.yaml
      scenario-safeguarding-escalation.yaml
      scenario-contractor-outage.yaml
      scenario-tenant-data-request.yaml
    state-models.yaml
  architecture/
    components/
      actors.yaml
      identities.yaml
      external-systems.yaml
      tenant-repairs-solution.yaml
      deployment.yaml
    relationships.yaml
    contracts.yaml
    implementation.yaml
    deployment-settings.yaml
  data/
    schemas.yaml
    choices.yaml
    flows.yaml
  ui/
    interfaces.yaml
    storyboards.yaml
  security/
    boundaries.yaml
    crossings.yaml
    access-rules.yaml
    business-units.yaml
    security-roles.yaml
    teams.yaml
  governance/
    stakeholders.yaml
    decisions.yaml
    references.yaml
    validation-rules.yaml
    assumptions.yaml
    quality-and-risks.yaml
    test-cases.yaml
  views/
    ...curated view definitions...
```

Folders exist only where they contain a meaningful collection. `profile.yaml` and `realizations.yaml` sit directly under `model/` because neither needs a folder of its own.

## Start here

- `generated/model.json` is the compiled payload rendered by the workbench viewer, with clickable traceability, embedded prototype states, and annotations.
- `generated/review-dashboard.md` leads with unresolved questions, risks, decisions, contracts, fitness, and evidence gaps.
- `generated/plan-summary.md` explains the designed plan, scope, requirements, acceptance criteria, assumptions, and decisions.
- `generated/raci-matrix.md` checks responsible, accountable, consulted, and informed roles across every scenario stage.
- `generated/usability-test-plan.md` turns each storyboard into a task-based prototype study.
- `generated/verification-plan.md` maps all stable acceptance criteria to tests.
- `generated/implementation-plan.md` gives coding agents ordered artifacts, work, contracts, access rules, state, and deployment settings.
- `generated/traceability.md` traces each scenario stage from RACI accountability through execution, technology, rationale, data flows, and prototype screens.
- `generated/technology-inventory.md` explains every named technology and its design reason.
- `generated/data-dictionary.md` documents Dataverse entities, message schemas, choice sets, relationships, and data flows.
- `generated/markdown/view-dataverse-erd.md` shows the Dataverse ERD.
- `generated/lint-report.md` records structural, referential, and semantic findings.
- `generated/ui-traceability.md` maps screens and actions to the navigable prototype and storyboards.
- `generated/index.md` is the Mermaid diagram gallery.
- [`prototype.html`](prototype.html) is the navigable UI prototype.
- [`CRITICAL-REVIEW.md`](CRITICAL-REVIEW.md) records the problems found in earlier versions and the corrections made.

## Validate, lint, and regenerate

From the v1.0 skill package:

```bash
node ./bin/solution-architecture.mjs validate ./examples/tenant-repairs/model
node ./bin/solution-architecture.mjs lint ./examples/tenant-repairs/model
node ./bin/solution-architecture.mjs generate ./examples/tenant-repairs/model \
  --out ./examples/tenant-repairs/generated
node ./bin/solution-architecture.mjs impact ./examples/tenant-repairs/model \
  system-contractor-scheduling \
  --out ./examples/tenant-repairs/generated
```

Review the generated `model.json` in the model explorer (unzip the shipped `viewer-dist.zip`, or the source project's `viewer-dist/`), which ships this model as a built-in preset and can also compile a ZIP of the `model/` folder entirely in the browser.

The model intentionally remains `in-review`. Its warnings, conditional decisions, planned fitness checks, provisional contracts, and open risks are genuine project work. Validation should expose uncertainty, not wallpaper over it.

All new automation uses Copilot Studio Workflows in the new experience. The example contains no Canvas App, Custom Page, Power Fx, classic Agent Flow, or Power Automate component.
