# Mermaid Flows Guide — Diagram Patterns for App Flow Visualization

## Contents

- [Required Diagrams](#required-diagrams)
- [1. User Journey Flow](#1-user-journey-flow)
- [2. Process/Status Flow](#2-processstatus-flow)
- [3. Data Interaction Flow](#3-data-interaction-flow)
- [4. Optional: Page Flow Diagram](#4-optional-page-flow-diagram)
- [Diagram Placement](#diagram-placement)
- [Validation](#validation)
This resource defines the Mermaid diagram conventions used alongside HTML wireframes to
visualize application flow, entity lifecycle, and system integration.

## Required Diagrams

Every wireframe set must include at least these three Mermaid diagrams:

| Diagram | Type | Purpose |
| --- | --- | --- |
| User Journey Flow | `flowchart TD` | How personas navigate through screens |
| Process/Status Flow | `stateDiagram-v2` | Entity lifecycle states and transitions |
| Data Interaction Flow | `flowchart LR` | UI → Service Layer → Data Source relationships |

---

## 1. User Journey Flow

Shows how users navigate between screens. Each node is a screen from the wireframe set.
Edges represent navigation links (matching the `<a href>` links in the wireframes).

### Journey Pattern

```mermaid
flowchart TD
  Home[Home / Dashboard] --> List[Request List]
  Home --> Admin[Admin Panel]
  List --> Detail[Request Detail]
  Detail --> |Edit| Detail
  Detail --> |Approve| List
  Detail --> |Reject| List
  Detail --> |Back| List
  List --> Create[New Request]
  Create --> |Save| List
  Create --> |Cancel| List
  Admin --> Home
```

### Journey Rules

- **One node per wireframe screen.** Node labels should match screen names.
- **Edges match wireframe links.** Every `<a href>` in the wireframes should appear as an edge.
- **Label action edges.** Use edge labels for actions: `-->|Approve|`, `-->|Save|`, `-->|Back|`.
- **Use `TD` (top-down) direction** for user journey flows — reads like a sitemap.
- **Mark role-restricted screens.** Use a different node shape for restricted screens:
  `Admin{{Admin Panel}}` (hexagon) or add a note.
- **Show persona entry points.** If different personas start at different screens, use
  separate start nodes: `UserStart([User]) --> Home` and `AdminStart([Admin]) --> Admin`.

### Multi-Persona Example

```mermaid
flowchart TD
  User([Staff User]) --> Home[Home]
  Manager([Manager]) --> Home
  Admin([Admin]) --> AdminPanel{{Admin Panel}}

  Home --> RequestList[Request List]
  RequestList --> RequestDetail[Request Detail]
  RequestDetail -->|Edit| RequestDetail
  RequestDetail -->|Submit| RequestList
  RequestDetail -->|Back| RequestList

  Home --> MyApprovals[My Approvals]
  MyApprovals --> RequestDetail

  AdminPanel --> UserMgmt[User Management]
  AdminPanel --> Settings[System Settings]
  AdminPanel --> Home
```

---

## 2. Process/Status Flow

Shows the lifecycle of a key entity (e.g., a request, order, case) as a state machine.
This diagram aligns with status fields in the data model.

### Status Pattern

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Submitted : Submit
  Submitted --> InReview : Assign reviewer
  InReview --> Approved : Approve
  InReview --> Rejected : Reject
  InReview --> NeedsRevision : Request changes
  NeedsRevision --> Submitted : Resubmit
  Approved --> Closed : Complete
  Rejected --> [*]
  Closed --> [*]
```

### Status Rules

- **Use `stateDiagram-v2`** — supports transition labels and nested states.
- **One diagram per key entity.** If the app manages requests and invoices, create
  separate state diagrams for each.
- **Transition labels match actions.** The label on a transition should match the
  button/action in the wireframe that triggers it (e.g., "Approve", "Submit").
- **Include terminal states.** Always show `[*]` for start and end.
- **Match the data model.** Status values in the diagram must match the option set /
  enum values in the schema design.

### Nested States Example

For complex flows, use nested states:

```mermaid
stateDiagram-v2
  [*] --> Draft

  state Review {
    [*] --> PendingReview
    PendingReview --> Level1 : Auto-route
    Level1 --> Level2 : Escalate
    Level1 --> Approved : Approve
    Level2 --> Approved : Approve
    Level2 --> Rejected : Reject
  }

  Draft --> Review : Submit
  Review --> NeedsRevision : Request changes
  NeedsRevision --> Review : Resubmit
  Approved --> Closed : Finalize
  Rejected --> [*]
  Closed --> [*]
```

---

## 3. Data Interaction Flow

Shows how the UI communicates with backend services and data sources.
This diagram bridges the UX design and the data architecture.

### Data Pattern

```mermaid
flowchart LR
  UI[Code App / Power Pages UI] --> SL[Service Layer]
  SL -->|Read/Write| DV[(Dataverse)]
  SL -->|Read/Write| SQL[(Azure SQL)]
  SL --> Cache[Query Cache]
  DV -.->|Webhooks| SL
```

### Data Rules

- **Use `LR` (left-right) direction** — reads as a data flow pipeline.
- **Show the service layer.** Even in wireframe-stage planning, show that the UI
  does not talk directly to data sources.
- **Label data operations.** Use edge labels: `Read`, `Write`, `Read/Write`, `Webhook`.
- **Show caching.** If the architecture includes query caching (React Query, etc.),
  include it as a node.
- **Distinguish data sources.** Use cylinder shapes `[( )]` for databases/stores.
- **Show external integrations.** If the app calls external APIs, show them:
  `SL -->|API call| ExtAPI[External API]`.

### Detailed Example

```mermaid
flowchart LR
  subgraph Frontend
    App[React App] --> QC[React Query Cache]
  end

  subgraph Service Layer
    RS[Request Service] 
    US[User Service]
    NS[Notification Service]
  end

  subgraph Data Sources
    DV[(Dataverse)]
    SQL[(Azure SQL)]
    Email[Email Service]
  end

  QC --> RS
  QC --> US
  RS -->|CRUD| DV
  US -->|Read| DV
  RS -->|Analytics| SQL
  NS -->|Send| Email
  DV -.->|Webhook: on approve| NS
```

---

## 4. Optional: Page Flow Diagram

For complex multi-step forms or wizards, a page flow diagram shows the exact
sequence of steps:

```mermaid
flowchart LR
  Step1[Step 1: Basic Info] --> Step2[Step 2: Details]
  Step2 --> Step3[Step 3: Attachments]
  Step3 --> Step4[Step 4: Review & Submit]
  Step4 -->|Submit| Confirm[Confirmation]
  Step4 -->|Back| Step3
  Step3 -->|Back| Step2
  Step2 -->|Back| Step1
  Step1 -->|Cancel| Home[Home]
```

---

## Diagram Placement

Mermaid diagrams go in the **plan document** (not in separate files). They correspond
to Sections 9.1, 9.2, and 9.3 of the plan template in the `team-planning` skill.

When used standalone (outside planning), include the diagrams in a `docs/WIREFRAMES.md`
file alongside the wireframe directory:

```text
docs/wireframes/
  index.html
  requests.html
  request-detail.html
  ...
WIREFRAMES.md    ← Contains file plan table + all Mermaid diagrams
```

---

## Validation

After creating all diagrams, verify:

- [ ] User journey flow has one node per wireframe screen
- [ ] User journey edges match the actual `<a href>` links in wireframes
- [ ] Process/status flow states match the entity status values in the data model
- [ ] Process/status transitions match the action buttons in wireframes
- [ ] Data interaction flow shows all data sources from the architecture
- [ ] Data interaction flow includes the service layer (no direct UI-to-DB connections)
- [ ] Multi-step wizard flows (if any) show both forward and back navigation
- [ ] All diagram syntax is valid (no Mermaid render errors)
