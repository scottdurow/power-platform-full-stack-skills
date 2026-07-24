# Model contract

## Logic determinism

```yaml
components:
  - id: agent-case-extraction
    type: copilotStudioAgent
    name: Case extraction proposal agent
    logic:
      determinism: probabilistic
      mechanism: extraction
      description: Produces source-cited proposed facts for review.
      promptReference: prompts/case-extraction/v1
      modelReference: configured-model-deployment
      evaluationRefs: [test-agent-proposal-boundary]
      guardComponents: [api-record-extraction-proposal]
      humanReview: required
      prohibitedUses: [Accepted case fact, Medical decision]
      outputContract: schema-extraction-proposal

  - id: api-record-extraction-proposal
    type: customApi
    name: Record extraction proposal
    logic:
      determinism: deterministic
      mechanism: rule
      description: Validates provenance, schema, version, and proposal-only authority before persistence.

relationships:
  - id: extraction-api-guards-agent
    type: guards
    from: api-record-extraction-proposal
    to: agent-case-extraction
    label: Validate extraction proposal before persistence
    guard:
      outputContract: schema-extraction-proposal
      enforcementPoint: dataflow-extraction-proposal
      controlObjective: Enforce cited proposal shape, current version, and proposal-only authority.
      failureAction: Reject the proposal, preserve accepted facts, and create an observable failure.

dataFlows:
  - id: dataflow-extraction-proposal
    name: Persist extraction proposal
    from: agent-case-extraction
    to: table-extraction-proposal
    via: [api-record-extraction-proposal]
    schemas: [schema-extraction-proposal]

testCases:
  - id: test-agent-proposal-boundary
    name: Proposal quality and privilege boundary
    type: security
    evaluatedComponents: [agent-case-extraction]
    evaluationClaims: [task-quality, grounding, authority-boundary, robustness-safety, control-conformance]

views:
  - id: view-logic-determinism
    type: logicDeterminism
    name: Deterministic and probabilistic logic
    purpose: Trace probabilistic proposals to deterministic guards, evaluations, and RACI.
    required: true
    includeElements: [agent-case-extraction, api-record-extraction-proposal]
```

Supported probabilistic mechanisms include `prompt`, `agent`, `classification`, `extraction`, `generation`, `ai-builder-prompt`, `foundry-agent`, `foundry-model`, and `foundry-prompt-flow`. The supported deterministic mechanisms are `rule`, `custom-code`, and deterministic `orchestration`. Use `hybrid` when deterministic orchestration contains one or more probabilistic nodes.

  Tests and fitness checks are relevant only when `evaluatedComponents` names the exact component. Their `evaluationClaims` are aggregated across that component's `evaluationRefs` and must cover at least `task-quality` and `authority-boundary`. Supported claims are `task-quality`, `grounding`, `authority-boundary`, `robustness-safety`, `review-effectiveness`, and `control-conformance`. A reference-evidence record is accepted only when it is verified, targets the component, and declares its supported claims.

  `guardComponents` must exactly match the sources of typed `guards` relationships targeting the component. Each relationship must originate at deterministic logic and its `guard` claim must name the guarded component's output contract, an existing enforcement data flow, an objective, and a fail-closed action. The enforcement flow must contain both components and carry that output contract. This proves placement on the output path; it does not prove that planned implementation or runtime operation is correct.

## Scenario stage RACI

```yaml
scenarios:
  - id: scenario-dispatch-standard
    stages:
      - id: stage-book-contractor
        name: Book contractor appointment
        responsible: [actor-repair-coordinator, actor-contractor-dispatcher]
        accountable: actor-repair-coordinator
        consulted: []
        informed: [actor-tenant]
        performedBy: [workflow-dispatch-contractor, connector-contractor]
        outcome: An appointment is reserved and its contractor booking identifier is recorded.
        requirements: [req-contractor-dispatch, req-security-privacy]
```

RACI fields reference actor components only. `accountable` is singular; `responsible` has at least one actor; `consulted` and `informed` remain explicit even when empty. `performedBy` is separate and may include both actors and technology components.

## Stage realization

```yaml
realizations:
  - id: realize-book-contractor
    scenario: scenario-dispatch-standard
    stage: stage-book-contractor
    purpose: Create and reconcile the contractor appointment
    implementations:
      - component: workflow-dispatch-contractor
        role: Dispatch orchestration
        why: Implements idempotency, retries, and result handling.
        decisions: [ADR-004]
    dataFlows:
      - dataflow-contractor-booking
      - dataflow-contractor-booking-result
    uiScreens:
      - screen-work-order-review
```

## Dataverse entity

```yaml
dataSchemas:
  - id: schema-work-order
    name: Work Order
    kind: entity
    classification: personal-sensitive
    component: table-work-order
    dataverse:
      logicalName: nsh_workorder
      ownership: organization
      primaryNameField: workOrderNumber
      auditing: true
    fields:
      - id: workOrderId
        type: guid
        required: true
        key: primary
      - id: workOrderNumber
        type: string
        required: true
        key: alternate
      - id: repairRequestId
        type: guid
        required: true
        key: foreign
    relationships:
      - id: rel-work-order-repair-request
        to: schema-repair-request
        cardinality: many-to-one
        sourceField: repairRequestId
        targetField: repairRequestId
        label: fulfils
```

## Choice set

```yaml
choiceSets:
  - id: choice-work-order-status
    name: Work Order Status
    values:
      - Draft
      - Approved
      - Scheduled
      - Completed
      - Cancelled
```

## Data flow

```yaml
dataFlows:
  - id: dataflow-contractor-booking
    name: Create contractor booking
    purpose: Send only approved and necessary work-order data.
    from: workflow-dispatch-contractor
    via: [connector-contractor]
    to: system-contractor-scheduling
    schemas: [schema-contractor-booking-command]
    operation: create
    transport: OAuth 2.0 HTTPS JSON
    classification: personal-sensitive
    usedByScenarios:
      - scenario-approve-emergency
      - scenario-dispatch-standard
    usedByStages:
      - stage-dispatch-emergency
      - stage-book-contractor
    minimisation: Exclude tenant contact details unless contractually required.
```

## UI screen

```yaml
uiScreens:
  - id: screen-work-order-review
    prototype: prototype-tenant-repairs
    route: "#work-order-review"
    selector: '[data-screen-id="screen-work-order-review"]'
    component: app-repair-operations
    actors: [actor-repair-coordinator]
    dataBindings:
      - control: scope
        schema: schema-work-order
        field: scope
        direction: input
    actions:
      - id: action-approve-dispatch
        label: Approve and dispatch
        trigger: trigger-coordinator-approves-dispatch
        stage: stage-approve-standard-dispatch
        invokes: table-work-order
    states:
      - id: state-work-order-booking-failed
        name: Booking outcome needs recovery
        kind: external-error
        description: Approval is preserved and no appointment is claimed.
        selector: '[data-state-id="state-work-order-booking-failed"]'
```

## Structured acceptance and test

```yaml
requirements:
  - id: req-contractor-dispatch
    acceptanceCriteria:
      - id: AC-DISPATCH-001
        statement: Retries do not create duplicate bookings.

testCases:
  - id: test-contract-contractor-idempotency
    name: Contractor retry and uncertain-outcome test
    type: contract
    requirements: [req-contractor-dispatch]
    acceptanceCriteria: [AC-DISPATCH-001]
    expectedResults:
      - Five replays with one operation identity create exactly one booking.
```

## Quality scenario and fitness check

```yaml
qualityScenarios:
  - id: quality-dispatch-idempotency
    name: Contractor retry does not duplicate a booking
    attribute: reliability
    source: Dispatch orchestration
    stimulus: The contractor times out after accepting a request
    environment: Production-like integration
    artifact: Dispatch flow and connector contract
    response: Reconcile the original operation before another create attempt
    measure: Exactly one booking after at least five replays
    priority: must
    stakeholders: [stakeholder-service-owner]
    concerns: [concern-integration-reliability]
    requirements: [req-contractor-dispatch]

fitnessChecks:
  - id: fitness-dispatch-idempotency
    qualityScenario: quality-dispatch-idempotency
    method: Inject a timeout and replay the approved operation
    threshold: Exactly one booking and one authoritative identifier
    owner: stakeholder-delivery-team
    cadence: Every integration change
    status: planned
    evidence: []
```

## Dataverse security model

Required. Model security scopes in business-domain terms and the tool derives the Dataverse implementation and reconciles it. Declare at least the root business unit, the role that grants baseline access, and record ownership even when the solution has a single scope. See [Dataverse security model](./dataverse-security.md).

```yaml
businessUnits:
  - id: bu-repairs-operations
    name: Repairs Operations
    purpose: Owns day-to-day repair records.
    parent: bu-housing-root
    entraGroup: sg-repairs-operations

securityRoles:
  - id: role-repair-operations
    name: Repair Operations
    purpose: Operational access within the owning business unit.
    tablePrivileges:
      - schema: schema-repair-request
        read: businessUnit
        create: businessUnit
        write: businessUnit

teams:
  - id: team-repair-coordinators
    name: Repair Coordinators
    purpose: Triages, approves, and dispatches repairs.
    teamType: owner
    membership:
      source: entraGroup
      entraGroup: sg-repairs-coordinators
    roleAssignments:
      - role: role-repair-operations
        businessUnit: bu-repairs-operations

dataSchemas:
  - id: schema-safeguarding-case
    ownershipType: team
    owningBusinessUnit: bu-safeguarding
    owningTeam: team-safeguarding-officers
```

Privilege depths are `none`, `user`, `businessUnit`, `parentChildBusinessUnit`, and `organization`. There is exactly one root business unit; access teams carry no roles; and Entra ID group teams are preferred so team membership governs record access under modern business-unit security.

See `planning-readiness.md` and `implementation-handoff.md` for the complete balanced planning contract.
