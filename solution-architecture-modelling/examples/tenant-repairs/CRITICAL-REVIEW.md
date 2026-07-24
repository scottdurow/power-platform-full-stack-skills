# Critical review of version 0.2

<!-- markdownlint-disable MD029 -->

## Findings corrected in version 0.3

1. **The plan was implied rather than explicit.** The model had capabilities and scenarios, but no requirements, scope boundaries, acceptance criteria, assumptions, or open questions. Version 0.3 adds these as traceable planning records.
2. **Responsibility mixed accountability with execution.** Automated components appeared as the responsible party for business outcomes. Stages now separate `accountable` from `performedBy`.
3. **Technology was visible but its purpose was weakly traced.** Realizations listed artifacts but did not explain each component's role or rationale. Every stage now has one realization containing implementation roles, reasons, and architecture decisions.
4. **Data was represented as table names, not as an information design.** Version 0.3 adds entity and message schemas, field definitions, classifications, relationships, and explicit data flows.
5. **The interface was absent.** Version 0.3 adds stable screen and action IDs, a navigable prototype, and scenario storyboards that trace stages to screens and data.
6. **The deployment model was inconsistent.** An unmanaged development package was typed as a managed solution, and test had no deployment artifact. The revised model distinguishes source deployment, managed artifact, test deployment, and production deployment.
7. **Some technology was decorative.** MCP components were not required by any scenario or requirement and have been removed.
8. **Stale UML language remained after PlantUML was removed.** The profile and validation rules now describe Mermaid semantics only.
9. **Naming drift reduced clarity.** `solution-housing-repairs` is now consistently `solution-tenant-repairs`; UI names, IDs, and data records use one vocabulary.
10. **A folder existed for one file.** `model/realizations/stage-realizations.yaml` is now `model/realizations.yaml`; the profile is also moved to `model/profile.yaml`.

## Second-pass clarity corrections

11. **The whole-solution overview depended on leaf-level relationships, so major blocks could appear disconnected.** It now uses explicit high-level summary relationships selected by the view.
12. **Shared dispatch and notification flows were incorrectly labelled as standard-repair-only.** They now declare all scenarios and stages that use them.
13. **The outbound tenant notification mixed the message with the internal communication audit record.** These are now separate data flows with separate schemas and destinations.
14. **Approval and draft preparation changed data without named flows.** Work-order approval and AI draft preparation now have explicit data-flow records.
15. **Storyboards skipped automated stages and attached a standard dispatch action to the emergency path.** Every stage now has a frame, while automated frames no longer invent user actions.

16. **AI proposals and human decisions were nominally separate but shared one schema.** They now use distinct Triage Proposal and Triage Decision entities, with review tasks linked to the proposal and the human decision linked back for comparison.
17. **The standard scenario approved dispatch before preparing the work order.** It now starts from the accountable triage decision, prepares the draft, records approval, then books the contractor.
18. **Work-order approval fields were mandatory even for an AI-created draft.** Approval identity and timestamp are now optional until approval, with an explicit approval status.

19. **Some technology had a name but no traceable reason, especially identities, telemetry, policy, and reference-data synchronization.** Their purposes and governing decisions are now explicit, and the generator produces a complete technology inventory.
20. **Requirements were attached only at scenario level, making every stage appear to satisfy everything.** Each stage now names the requirements it directly fulfils.

21. **Deployment was modelled as part of repair operations and shared an ADR with the Dataverse record design.** Controlled solution change is now a distinct capability and deployment has its own decision.
22. **The contractor and Microsoft 365 systems were visible in diagrams but not consistently included in scenario realizations.** Both are now traced through every stage that uses them.
23. **The standard work-order data-flow view listed approval before drafting.** The generated flow now follows the scenario chronology.

## Dataverse and validation corrections in version 0.4

24. **The generic data-model view mixed persistent Dataverse records with transient message contracts.** Version 0.4 introduces a required Dataverse ERD containing only persistent entity schemas; message contracts remain in the data dictionary and data-flow views.
25. **Relationships were inferred from labels and similarly named fields.** Every relationship now has a stable ID, source field, target field, and cardinality, allowing joins to be validated.
26. **Dataverse physical semantics were underspecified.** Entity schemas now state logical table names, ownership, primary-name fields, auditing, primary keys, alternate keys, foreign keys, and choice sets.
27. **Table coverage could drift.** The linter now enforces a one-to-one mapping between Dataverse table components and entity schemas and requires the ERD to contain every entity.
28. **Validation returned strings but offered no automation format.** The skill now emits Markdown, JSON, and SARIF lint reports, with strict mode for environments that prohibit unresolved warnings.
29. **A clean validator could be mistaken for proof that the design was factually correct.** Version 0.4 explicitly distinguishes provable consistency errors from review warnings and assumptions requiring human evidence.

## Planning-readiness corrections in version 1.0

30. **Stakeholders and concerns were implicit.** Version 1.0 adds stakeholder review responsibilities, prioritized concerns, concern-to-plan coverage, and view audiences. Existing curated views are retained rather than multiplied for framework compliance.
31. **Architecture fitness was absent.** Measurable quality scenarios now cover usability, accessibility, human decision comprehension, tenant isolation, idempotency, performance, recovery, deployment, and evidence capacity. Each has a planned fitness check, owner, threshold, cadence, status, and evidence links.
32. **AI-generated claims could look accepted without governance.** Model provenance is explicit. Decisions now include context, alternatives, consequences, owners, evidence, and review triggers. Choices affected by unresolved assumptions remain conditional rather than accepted.
33. **Risks and threats were invisible.** The model now records security, privacy, human-factors, operational, capacity, cost, and workflow-integrity risks with owners, responses, residual risk, affected records, and verification.
34. **Storyboards covered only happy paths.** Stable UI state IDs now represent validation, loading, empty, permission, external failure, success, and recovery states in the physical prototype. Each storyboard has a generated task-based usability test.
35. **Acceptance criteria were prose-only.** Twenty-five stable criterion IDs now map to usability, accessibility, contract, security, performance, recovery, deployment, and acceptance tests. Generation reports complete criterion coverage without claiming that planned tests have passed.
36. **A coding agent had to infer implementation order and boundaries.** The model now produces thirteen implementation artifacts and eight dependency-ordered work items with source roots, contracts, tests, build commands, deployment units, stop conditions, and exit criteria.
37. **External and privileged operations were descriptive.** Version 1.0 adds versioned contracts, error and retry semantics, operation-level access rules, denial behavior, and lifecycle transition models for repair and work-order state.
38. **Dataverse metadata was not provisionable.** Persistent schemas now include table and column logical/schema/display names, text and file limits, date behavior, defaults, lookup targets, stable numeric choice values, relationship schema names and cascades, ownership, source of truth, residency, retention, auditing, and change tracking.
39. **Power Platform ALM was topology-only.** Deployment settings now record publisher, prefix, solution identity, versioning, source root, environment variables, connection references, quality gates, managed upgrade strategy, migrations, settings files, and rollback or forward-fix behavior.
40. **Security crossings could be omitted silently.** Every external data flow now requires both a contract and a security crossing. The previously missing property-master synchronization crossing is explicit.
41. **Impact analysis used substring searches and missed record kinds.** Exact-ID typed reverse-reference analysis now covers nested criteria, stages, actions, states, transitions, operations, tests, artifacts, and work items while limiting governance records to review leaves.
42. **Validation could pass generator-invalid records.** The JSON Schema now defines complete generator-consumed records, rejects unknown fields, duplicate YAML keys, nested ID collisions, and Mermaid identifier collisions. Generation cleans stale view outputs and writes a portable, hashed manifest.
43. **Lint findings were hard to navigate.** JSON and SARIF findings now include source file and line locations when a record ID can be resolved.
44. **The emergency path approved and dispatched a work order without explicitly creating it.** The coordinator assessment now creates a pending emergency work-order draft before the duty manager transition.
45. **Human triage persistence was typed as an update even though the accountable decision is a separate record.** The data flow now uses `create`, preserving proposal/decision separation.
46. **Property synchronization depended on a tenant lookup without synchronizing the tenant identity reference.** A separate minimized tenant synchronization flow now precedes property validation and shares the governed property-platform contract and crossing.
47. **Dispatch audit criteria had no append-only attempt entity.** The new Dispatch Attempt table records correlation, operation identity, attempt number, timestamps, result, booking ID, status/error details, and reconciliation for every call and retry.
48. **Failure and retry state transitions used a test-case ID as their trigger.** They now use explicit contractor-failure and coordinator-recovery business triggers; tests verify those runtime semantics.
49. **Review required jumping among Markdown reports, Mermaid files, prototypes, and YAML.** Generation now emits one self-contained architecture browser with a guided tour, static/dynamic/UI groupings, clickable SVG projections, global semantic search, source-aware incoming/outgoing traceability, embedded prototype states, local annotations, and annotation export.
50. **The first dynamic browser projection placed all scenario stages on one unreadable timeline.** Responsibility views now use a graph layout that renders each scenario as a separate horizontal lane and highlights the selected stage and related links.
51. **Embedded prototypes repeated their own navigation chrome and obscured the selected state.** The browser injects embedded-review styling and route/state initialization so the referenced screen is immediately visible.
52. **New designs could still choose Canvas Apps, Custom Pages, Power Fx, classic Agent Flows, or Power Automate.** The profile now prohibits those component types and technology terms unless a typed legacy exception records an owner, replacement, retirement plan, date, and approved or temporary status.
53. **The worked example still used classic Agent Flows and Power Automate cloud flows.** All seven automation components now use the new Copilot Studio Workflow type and artifact contract, aligned with Microsoft's new workflows experience.
54. **The example's scenarios did not stress restricted data, systemic outage recovery, or tenant data lifecycle.** Version 1.0 now includes safeguarding escalation, prolonged contractor outage recovery, and tenant repair-data access/deletion scenarios with accountable roles, restricted schemas, modern Workflows, prototype states, storyboards, and usability/security tests.

## Honest residual limits

- Planned fitness checks are not evidence. The model remains `in-review` until representative usability studies, contract tests, security tests, performance checks, recovery drills, and deployment rehearsals produce verified results.
- The contractor operation and idempotency guarantee, tenant identity mapping, and repair-evidence capacity remain unresolved assumptions with owners, validation methods, dates, and fallbacks.
- The physical Dataverse metadata is detailed enough for generation, but permanent settings still require human approval before provisioning.
- Impact analysis identifies exact structural dependents; it does not yet classify backward compatibility or generate data migrations automatically.
- The method intentionally uses lightweight stakeholder concerns and curated Mermaid views rather than requiring complete TOGAF, ArchiMate, UML, ATAM, DDD, Event Storming, Team Topologies, or Wardley artifacts for every project. Add those techniques only when their decision value justifies the review cost.

<!-- markdownlint-enable MD029 -->
