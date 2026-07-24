# Planning readiness

A useful planning model is not a miniature implementation and not an exhaustive architecture framework workbook. It gives the project team enough structure to review the proposed change, expose uncertainty, compare material alternatives, test the intended experience, and decide whether implementation may start.

## Four independent gates

### Model validity

The model parses, generates safely, and satisfies declared shape, reference, mapping, identity, and coverage rules.

Validity does not prove that a claim is true or that a design will meet its quality targets.

### Review readiness

A human can answer:

- Who is affected and which concerns matter?
- Who is responsible, who is singularly accountable, who must be consulted, and who must be informed for every scenario stage?
- What is in and out of scope?
- Which assumptions, risks, contracts, and decisions remain unresolved?
- What alternatives and consequences were considered?
- What does the intended interaction look like in normal, failure, and recovery states?
- Which evidence is verified, planned, or missing?

The generated `review-dashboard.md` starts with gaps rather than diagrams.

The generated `usefulness-assessment.md` checks whether the model has the structural evidence needed for review and handoff. Its score is diagnostic, not an approval. A high score can coexist with unresolved assumptions, open critical risks, provisional contracts, and planned usability work.

### Implementation readiness

A coding agent or delivery team can answer:

- Which contracts, access rules, and state transitions constrain implementation?
- Which permanent Dataverse names, types, ownership, and choice values are fixed?
- Which security scopes govern access to each entity?
- Which unresolved facts block work and require a human decision?

Provisionable metadata, contracts, and security scopes constrain implementation. They do not authorize guessing.

### Fitness status

Current evidence shows whether measurable quality scenarios pass in the intended environment. A planned test is not passing evidence.

Keep validity and fitness separate. A model can be valid and review-ready while fitness remains unproven.

## Concern-driven formality

Use formal records where the cost of being wrong, the difficulty of reversal, or the need for evidence justifies them.

Examples:

- Use a quality scenario for response time, accessibility, tenant isolation, idempotency, recovery, deployability, or capacity when it changes design or approval.
- Use a state model for approval, dispatch, payment, inventory, or another lifecycle where invalid transitions cause harm.
- Use threat metadata for exposed assets and boundaries where attack or privacy reasoning is material.
- Use physical Dataverse metadata before provisioning permanent logical names, types, ownership, choice values, and relationships.

Do not create quality scenarios or views simply to populate every possible category.

## Stakeholder concern coverage

Actors perform work in scenarios. Stakeholders review architecture concerns. A person or role can be both, but the concepts are distinct.

Each stakeholder declares concerns and review responsibilities. Each concern states its priority and traces to requirements, quality scenarios, risks, decisions, or views.

Each curated view declares:

- `audiences`: stakeholders expected to use it
- `concerns`: questions the view helps answer
- `purpose`: the precise architectural question

A stakeholder-concern-view link improves review coverage. It is not evidence that the design is suitable.

## Stage responsibility and RACI

Every scenario stage declares one or more responsible actors, exactly one accountable actor, and explicit consulted and informed lists. Review `raci-matrix.md` across scenarios to find missing ownership, overloaded roles, and hand-offs that rely on unstated coordination.

Keep execution separate. `performedBy` may include software and automation; RACI may not. A workflow can execute a task, but a human or business role remains responsible and accountable for its outcome.

## Quality scenarios and fitness checks

A quality scenario contains:

- source
- stimulus
- environment
- affected artifact
- expected response
- measurable threshold
- concerned stakeholders and requirements

A fitness check contains:

- method or command
- threshold
- owner
- cadence
- status
- evidence references

Use statuses honestly:

- `planned`: the check has not produced passing evidence
- `passing`: current evidence meets the threshold
- `failing`: current evidence does not meet the threshold
- `expired`: evidence is too old or no longer applies
- `not-applicable`: the scenario was deliberately excluded with review justification

## Risk and evidence discipline

Risks state likelihood, impact, owner, response, affected records, verification, and residual risk. Threat and asset fields are optional when a security or privacy taxonomy helps analysis.

References distinguish:

- `planned`: expected artifact does not yet exist
- `available`: artifact exists but has not been independently verified
- `verified`: reviewer, date, and content hash are recorded
- `expired`: evidence no longer supports the current claim

Do not mark a decision accepted if an unresolved assumption affects one of its targets.

## Prototype and usability review

A prototype is valuable because it exposes interaction assumptions before implementation. It becomes more useful when screens, actions, and states share stable IDs with storyboards and tests.

Model relevant states such as:

- default
- loading
- empty
- validation error
- permission denied
- external error
- success
- recovery

Every storyboard must have a task-based usability test. Include:

- participant
- starting context
- task, not click instructions
- expected journey
- observable outcomes
- completion, errors, hesitation, comprehension, and recovery observations

Generated usability tests are a research plan, not research findings. Record participant evidence outside the model and link it as a verified reference.

The browser storyboard view must leave enough room to inspect the actual interface. Use the horizontal frame filmstrip for navigation and expanded preview for screenshots, dense forms, comparison tables, and recovery consoles. Do not accept a storyboard review where the prototype is reduced to a thumbnail or the primary outcome/action is consistently below the visible frame.

## Human review sequence

1. Run validation and normal lint.
2. Open the generated architecture browser and follow its guided tour.
3. Review unresolved questions, assumptions, high-impact risks, provisional contracts, and evidence gaps.
4. Click through static, dynamic, and UI/prototype views; inspect source-aware traces and annotate gaps.
5. Walk generated usability tasks through the prototype with representative participants.
6. Review the RACI matrix, requirements, criteria, alternatives, consequences, and concern coverage.
7. Review data, security, state, contracts, deployment, and operations.
8. Review the implementation boundary, contracts, and unresolved facts that block work.
9. Approve, keep conditional, reject, or defer each material decision explicitly.
10. Regenerate and compare source and output hashes after model changes.
