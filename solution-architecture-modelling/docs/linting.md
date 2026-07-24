# Model linting

The linter is deliberately stricter than YAML parsing.

Duplicate YAML keys are rejected before merging. Distinct IDs that collapse to one Mermaid identifier are also rejected.

## Three levels

### Shape

The merged canonical model is checked against `semantic-model.schema.json`. This catches missing required sections, wrong types, empty required values, and malformed records.

### Referential and semantic consistency

The linter checks references and relationships across planning, scenarios, architecture, data, security, deployment, views, and prototype records.

Examples:

- a scenario stage references a missing requirement
- a realization references a component that does not exist
- a view contains a missing relationship
- a diagram element (actor, external system, environment, deployment...) is orphaned with no relationship or containment connecting it to the rest of the view
- a Dataverse lookup points at a field of the wrong type
- a storyboard action belongs to another screen
- a data flow claims a stage from another scenario

### Human confirmation

Software cannot prove that an external API supports an operation, that a business policy is correct, or that a selected product is suitable. Those remain assumptions, open questions, references, or review findings.

Canonical `validationRules` must name their enforcement in `implementation`. Use a recognized built-in rule identifier when the linter enforces the assertion, or `human-review` when evidence and accountable review are required. Unknown implementation identifiers fail validation; `human-review` rules produce an explicit warning and never masquerade as automated proof.

### Planning readiness

A profile may require additional review and handoff coverage:

- stakeholder concerns and view audiences
- decision and assumption lifecycle
- risks, quality scenarios, and fitness checks
- contracts, access rules, and lifecycle state models
- stable acceptance criteria and test coverage
- storyboard-derived usability tests and physical UI states
- business-domain security scopes (business units, roles, teams, and ownership)
- provisionable Dataverse table, column, relationship, and choice metadata

These checks prove declared coverage and consistency. They do not turn planned tests into passing evidence.

## Commands

```bash
node ./bin/solution-architecture.mjs lint ./model
node ./bin/solution-architecture.mjs lint ./model --strict
node ./bin/solution-architecture.mjs lint ./model --format json --out lint.json
node ./bin/solution-architecture.mjs lint ./model --format sarif --out lint.sarif
```

`--strict` returns a failing exit code when warnings remain. Use it for models that must contain no unresolved assumptions.

JSON and SARIF findings include source file and line locations when a record ID can be resolved to its YAML origin.

## CI recommendation

Run normal linting on every pull request. Upload SARIF to GitHub code scanning. Generate artifacts into a temporary folder and compare them with the committed outputs so stale diagrams cannot pass review.

Use strict lint for an approval or release gate only when every warning must be resolved. During early planning, genuine assumptions and open high-impact risks should remain visible rather than being rewritten as false certainty.

Generation is transactional: a complete pack is built in a sibling staging directory and replaces the prior pack only after success. The manifest contains only files emitted by that generation run. It records canonical model, profile, embedded prototype, browser template, browser revision, combined generation-input, and per-file SHA-256 hashes. Supplemental impact and SARIF outputs may coexist with a pack but are not silently certified by regeneration.
