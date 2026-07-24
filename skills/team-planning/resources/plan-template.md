# Consolidated Plan Template

The Lead uses this template to merge all planning outputs into one implementation-ready document.

---

## [App/Site Name] — Implementation Plan

### 1. Executive Summary

**Product Type:** [Power Apps Code App | Power Pages code site | Model-Driven App | Hybrid (multi-layer)]

**Primary Data Backend:** [Dataverse | Azure SQL | Hybrid]

**Purpose:** [One paragraph describing what will be built, for whom, and why now]

**Success Metrics:**

- [Metric 1]
- [Metric 2]
- [Metric 3]

**Experience Layers** (one data core, one or more surfaces — mark all that apply):

| Layer | Included? | Actor served | Owning skill |
| --- | --- | --- | --- |
| Model-driven app | [Y/N] | [internal staff] | `dataverse-solution-web-api` (`ui-forms.md`, `ui-views-queries.md`, `ui-app-modules.md`) |
| Power Apps Code App | [Y/N] | [internal] | `power-apps-code-apps` |
| Generative pages (in MDA) | [Y/N] | [internal] | `power-apps-genpage` |
| PCF component | [Y/N] | [internal] | `power-apps-pcf` |
| Declarative agent + widgets | [Y/N] | [M365 Copilot users] | `power-apps-declarative-agent` |
| Power Pages portal | [Y/N] | [external/anonymous] | `power-pages` |
| Custom API plugins | [Y/N] | [cross-channel] | `dataverse-solution-web-api` (`logic-custom-api-plugins.md`) |

### 2. Immutable Decisions (Must Be Confirmed)

> These decisions are expensive or impossible to change later. Confirm before implementation.

| Decision Area | Chosen Value | Existing/New | Why | User Confirmed (Y/N) |
| --- | --- | --- | --- | --- |
| Existing solution strategy | [solution unique name] | [Existing/New] | [reason] | [Y/N] |
| Publisher strategy | [publisher unique name] | [Existing/New] | [reason] | [Y/N] |
| Published prefix | [prefix] | [Existing/New] | [reason] | [Y/N] |
| Option value prefix | [number] | [Existing/New] | [reason] | [Y/N] |
| Dataverse table logical naming convention | [convention] | [Existing/New] | [reason] | [Y/N] |
| Dataverse ownership model baseline | [User/Team/Org Owned] | [Existing/New] | [reason] | [Y/N] |
| Azure SQL database/schema naming | [db].[schema] | [Existing/New] | [reason] | [Y/N] |
| Tenancy partitioning model | [single/multi/region-partitioned] | [Existing/New] | [reason] | [Y/N] |

### 3. Existing Assets Inventory

#### 3.1 Existing Power Platform Assets

| Asset Type | Name | Owner | Reuse Plan |
| --- | --- | --- | --- |
| Solution | [name] | [team] | [reuse/create new] |
| Publisher | [name/prefix] | [team] | [reuse/create new] |
| Dataverse Table | [logical name] | [team] | [reuse/extend/new] |
| App/Site | [name] | [team] | [reuse/replace] |

#### 3.2 Existing Azure SQL Assets

| Asset Type | Name | Owner | Reuse Plan |
| --- | --- | --- | --- |
| Server | [name] | [team] | [reuse/new] |
| Database | [name] | [team] | [reuse/new] |
| Schema | [name] | [team] | [reuse/new] |
| Stored Procedures | [list] | [team] | [reuse/new] |

### 4. Discovery Questionnaire (Skill-Aligned)

#### 4.1 Business & UX

- Personas and roles: [answer]
- Top 3 critical journeys: [answer]
- Internal/external audience split: [answer]
- Anonymous access required (Power Pages): [answer]

#### 4.2 Data & Integration

- System of record by domain: [answer]
- Dataverse/Azure SQL boundary: [answer]
- Integration pattern (`shared_sql`, API, direct Dataverse): [answer]
- Existing entities/tables to reuse: [answer]

#### 4.3 Security & Compliance

- Role matrix and approval authority: [answer]
- Sensitive data categories (PII/financial/legal): [answer]
- Audit and retention requirements: [answer]
- Data residency constraints: [answer]

#### 4.4 ALM & Delivery

- Environment map (Dev/Test/Prod): [answer]
- Release cadence and approval gates: [answer]
- Required smoke tests before sign-off: [answer]
- Rollback expectations: [answer]

### 5. Personas and Access Model

| Persona | Surface | Auth Mode | Main Capabilities |
| --- | --- | --- | --- |
| [Persona A] | [Code App/Power Pages] | [AAD/Auth provider] | [tasks] |
| [Persona B] | [Code App/Power Pages] | [AAD/Auth provider] | [tasks] |

### 6. Data Model & Contracts

#### 6.0 Entity-Relationship Diagram (required — inline)

> Inline the ERD here as a fenced ` ```mermaid ` `erDiagram` block. Do **not** link to an
> externally rendered image or write "see the ERD in the planning artifacts" — the reader of
> this document must see the diagram source. Replace the example below with the real entities.

```mermaid
erDiagram
    PROJECT ||--o{ TASK : "has"
    PROJECT {
        string name
        string status
    }
    TASK {
        string title
        string status
        datetime dueDate
    }
```

#### 6.1 Dataverse Scope

For each table include:

- Logical name, display names (singular/plural)
- Ownership type
- Primary name field
- Required columns and immutable types
- **File/Image columns** — store documents in `File` columns and pictures in `Image`
  columns (never base64 in a text/`Memo` column); note the max size and which surface
  uploads and which downloads them
- Relationship definitions and cascade behavior

#### 6.2 Azure SQL Scope

For each table/view/procedure include:

- Schema, object name, key strategy
- Required columns and immutable types
- Read/write patterns
- Performance constraints (indexes, expected volume)

#### 6.3 Domain Contract Map

| Domain Object | Dataverse Table | Azure SQL Object | Ownership |
| --- | --- | --- | --- |
| [object] | [table] | [schema.object] | [team] |

#### 6.4 File & Image Handling

List every uploaded/downloaded file so it is designed in — not bolted on. Documents
belong in `File` columns and pictures in `Image` columns; never base64 into a text
column. Name the surface and mechanism that moves the bytes each way.

| Column (type) | Table | Uploaded by (surface · mechanism) | Downloaded by (surface · mechanism) | Max size |
| --- | --- | --- | --- | --- |
| [`col` (File)] | [table] | [Power Pages · `/_api/.../col` with `x-ms-file-name`] | [Code App · block API `InitializeFileBlocksDownload`] | [KB] |
| [`col` (Image)] | [table] | [Model-driven form / `/_api` image endpoint] | [read via image URL / `$value`] | [KB] |

> If the app has no file/image columns, state "None" so a reviewer knows it was
> considered rather than forgotten.

### 7. Navigation Architecture

#### 7.1 Information Architecture

| Level | Node | Route/Target | Persona Access |
| --- | --- | --- | --- |
| Primary | [Dashboard] | [/dashboard] | [roles] |
| Primary | [Requests] | [/requests] | [roles] |
| Secondary | [Request Detail] | [/requests/:id] | [roles] |

#### 7.2 Route Matrix

| Route | Purpose | Data Dependencies | Guard |
| --- | --- | --- | --- |
| `/` | [purpose] | [deps] | [public/auth/role] |
| `/requests` | [purpose] | [deps] | [public/auth/role] |
| `/requests/:id` | [purpose] | [deps] | [public/auth/role] |

### 8. Low-Fidelity Wireframes (HTML with Links)

> Provide minimal HTML mockups to validate navigation and screen intent before implementation.
> Load the `ui-wireframes` skill for conventions, HTML templates, and validation checklists.

#### 8.1 Wireframe File Plan

| File | Screen | Linked To |
| --- | --- | --- |
| `docs/wireframes/index.html` | Home | `requests.html`, `suppliers.html` |
| `docs/wireframes/requests.html` | Request list | `request-detail.html`, `index.html` |
| `docs/wireframes/request-detail.html` | Request detail/edit | `requests.html` |

#### 8.2 Wireframe Rules

- Keep visual fidelity intentionally low (layout blocks + labels + links only)
- Include all primary and secondary navigation links
- Include key actions as simple buttons/anchors
- Include "Back" and "Next" links where task flow requires them

#### 8.3 Wireframe Acceptance Criteria

- Every critical journey can be completed by clicking links in mockups
- No dead-end screen without a return path
- Role-restricted screens are clearly identified
- For any authenticated experience, a **sign-in / register** wireframe and a **"my records"**
  wireframe (e.g. *My Applications* with per-record status + withdraw/cancel action) exist and
  show the authenticated-only state — anonymous visitors are prompted to sign in before acting

### 9. Mermaid Flowcharts

> Load the `ui-wireframes` skill for Mermaid diagram patterns and conventions.

#### 9.1 User Journey Flow

```mermaid
flowchart TD
  A[Home] --> B[Requests List]
  B --> C[Request Detail]
  C --> D{Action}
  D -->|Approve| E[Status: Approved]
  D -->|Reject| F[Status: Rejected]
  E --> B
  F --> B
```

#### 9.2 Process/Status Flow

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Submitted
  Submitted --> InReview
  InReview --> Approved
  InReview --> Rejected
  Approved --> [*]
  Rejected --> [*]
```

#### 9.3 Data Interaction Flow

```mermaid
flowchart LR
  UI[Code App / Power Pages UI] --> SL[Service Layer]
  SL -->|Read/Write| DV[(Dataverse)]
  SL -->|Read/Write| SQL[(Azure SQL)]
  SL --> Q[Query Cache]
```

### 10. Security Architecture

#### 10.1 Role and Permission Matrix

| Role | Dataverse Rights | SQL Rights | UX Access |
| --- | --- | --- | --- |
| [role] | [CRUD scope] | [read/write scope] | [screens/routes] |

#### 10.2 Data Protection Controls

| Data Type | Protection | Enforcement Point |
| --- | --- | --- |
| [PII] | [masking/CLS] | [UI/API/DB] |
| [Financial] | [role restriction] | [UI/API/DB] |

#### 10.3 Authentication & Privileged Operations

> Every external/portal operation must declare whether it requires sign-in and whether it is a
> **privileged mutation**. Privileged mutations (submit-on-behalf, status transition, withdraw,
> approve, acting on another user's data) must NOT be exposed as client CRUD or via
> anonymous/Global table permissions — route them through a server-side gate (Custom API /
> Server Logic) that authenticates, enforces ownership, and validates the transition.

| Operation | Requires sign-in? | Privileged? | Enforcement (client CRUD / server gate) | Table-permission scope |
| --- | --- | --- | --- | --- |
| [Browse public catalog] | No | No | Client read (Web API) | Global read-only |
| [Submit application] | Yes | Yes | Server gate (Custom API / Server Logic) | Contact-scoped create via gate |
| [Withdraw own application] | Yes | Yes | Server gate — verifies ownership + valid transition | Contact-scoped |
| [View "my" applications] | Yes | No | Client read, owner-scoped | Contact-scoped read |

- No table is anonymous- or Global-writable for sensitive data.
- Ownership is enforced **server-side** (compare record owner to the current signed-in contact),
  not by hiding UI controls.

### 11. Service Layer and Integration Strategy

#### 11.1 IoC Strategy

| Stage | Service Implementation |
| --- | --- |
| Local development | In-memory services |
| Integration testing | Real Dataverse/SQL adapters |
| Production | Real services with observability |

#### 11.2 Interface Design

| Entity/Domain | Interface | Core Methods | Non-CRUD Methods |
| --- | --- | --- | --- |
| [Request] | `IRequestService` | list/get/create/update | approve/reject |

#### 11.3 Server-Side Logic (Custom API Plugins)

> For operations requiring elevated privileges, transactional atomicity, performance-sensitive batching,
> or reusable cross-app logic, design Dataverse Custom API plugins. Reference
> `../dataverse-solution-web-api/resources/logic-custom-api-plugins.md` for implementation details.

| Custom API Name | Purpose | Trigger(s) | Binding | Parameters | Consumers |
| --- | --- | --- | --- | --- | --- |
| [prefix_ApproveRequest] | [Validate + update status + create audit + notify] | [Transaction, Elevated Privs] | [Unbound / Entity-bound] | [RequestId: EntityReference] | [Code App, Power Pages, Power Automate] |

**Decision Log — Why Server-Side:**

| Operation | Client-Side Alternative | Why Server-Side Wins |
| --- | --- | --- |
| [Multi-record approval] | [Multiple PATCH calls] | [Must be atomic — partial approval is a data integrity risk] |
| [Create with child records] | [Sequential POST calls] | [Transactional — orphaned children if parent fails] |

**Client-Only Operations (no Custom API needed):**

| Operation | Why Client-Side Is Sufficient |
| --- | --- |
| [List/filter records] | [Read-only, user has direct security roles] |
| [Single-record update] | [Simple CRUD, no cross-entity validation] |

#### 11.4 Client-Side Data Integrity Analysis (Public-Facing Sites)

> **MANDATORY for Power Pages and any app exposing Web API to external/untrusted users.**
> Any multi-step read-check-write pattern on the client is a race condition and abuse vector.

**Operations requiring server-side enforcement:**

| Operation | Risk | Server-Side Solution | Field Protection |
| --- | --- | --- | --- |
| [Book a course (check places → create booking → decrement)] | [Race condition: two users read same availability, both book, capacity exceeded] | [Server Logic or Custom API: atomically check capacity, create booking, decrement in one call] | [Capacity field excluded from client-writable fields in table permissions] |

**Web API field write protection (table permissions):**

| Table | Fields Excluded from Client Write | Reason |
| --- | --- | --- |
| [Course] | [AvailablePlaces, CurrentEnrollment] | [Server-managed counters — client must not directly modify] |

**Verified safe client-side operations:**

| Operation | Why Safe |
| --- | --- |
| [View course listing] | [Read-only, no state mutation] |
| [Update own profile] | [Single-record CRUD, user-scoped, no shared state] |

### 12. Implementation Mapping to Skills

| Workstream | Primary Skill | Secondary Skill(s) |
| --- | --- | --- |
| Planning and challenge | `team-planning` | `dataverse-data-review` |
| ALM strategy | `powerplatform-alm` | `dataverse-prerequisites` |
| Dataverse schema work | `dataverse-solution-web-api` | `dataverse-prerequisites` |
| Model-driven app (forms, views, sitemap) | `dataverse-solution-web-api` (`ui-forms.md`, `ui-views-queries.md`, `ui-app-modules.md`) | `dataverse-prerequisites` |
| Server-side logic (Custom API plugins) | `dataverse-solution-web-api` (`logic-custom-api-plugins.md`) | `dataverse-prerequisites` |
| Code App implementation | `power-apps-code-apps` | `ioc-development-pattern`, `ui-vite-react` |
| Business-app UI (Fluent UI v9) | `ui-fluentui-react` | `power-apps-code-apps` |
| Generative pages (in an MDA) | `power-apps-genpage` | `dataverse-solution-web-api` |
| PCF components (grid/field) | `power-apps-pcf` | `dataverse-prerequisites` |
| Declarative agent + in-Copilot widgets | `power-apps-declarative-agent` | `dataverse-solution-web-api` |
| Power Pages implementation | `power-pages` | `ioc-development-pattern`, `ui-vite-react` |
| UX verification | `browser-automation` | - |

### 13. Build, Deploy, and Validation

#### 13.1 Build/Deploy Steps

| Step | Code App | Power Pages |
| --- | --- | --- |
| Build | `npm run build` | `npm run build` |
| Deploy | `pac code push` | site deploy workflow |
| Post-deploy smoke | Browser automation checklist | Browser automation checklist |

For **Hybrid (multi-layer) solutions**, also build and deploy each additional experience layer:

| Layer | Build | Deploy |
| --- | --- | --- |
| Model-driven app + schema | Metadata via Web API | Solution import / publish |
| Generative pages | Single-file `.tsx` | `pac model genpage upload` |
| PCF component | `npm run build` (pcf-scripts) | `pac pcf push` |
| Custom API plugin | `msbuild` (net462, strong-named) | Register assembly + Custom API (see `logic-custom-api-plugins.md`) |
| Declarative agent + widgets | Widget HTML; prompt in PA Studio | Save & Publish + Teams Admin Center upload (see `power-apps-declarative-agent`) |
| Solution package | Export | `pac solution import` |

#### 13.2 Smoke Test Checklist

- [ ] Authentication and landing route load
- [ ] Primary list and detail pages render
- [ ] Create/update workflow completes
- [ ] Role restrictions behave as expected
- [ ] Dataverse/SQL writes are visible and consistent

### 14. Risks, Assumptions, and Open Questions

#### 14.1 Risks

| Severity | Risk | Mitigation |
| --- | --- | --- |
| High | [risk] | [mitigation] |

#### 14.2 Assumptions

- [assumption 1]
- [assumption 2]

#### 14.3 Open Questions

- [question 1]
- [question 2]

### 15. Test Plan

> The Tester produces a comprehensive test plan that the Critic reviews. It covers unit, integration,
> browser, usability, and large-dataset testing with a clear mocking strategy.

#### 15.1 Unit Tests

##### Service Layer Tests

| Service/Interface | Method | Test Scenario | Mock Dependencies | Priority |
| --- | --- | --- | --- | --- |
| [IRequestService] | [create] | [Valid request creates record] | [Dataverse adapter] | [Critical] |

##### Component Tests

| Component | Test Scenario | Mock Dependencies | Priority |
| --- | --- | --- | --- |
| [RequestForm] | [Renders with default values] | [service layer] | [High] |

#### 15.2 Integration Tests

| Test Scenario | Real Dependencies | Mock Dependencies | Setup Required | Priority |
| --- | --- | --- | --- | --- |
| [Create request end-to-end] | [Dataverse] | [none] | [Test data seeding] | [Critical] |

#### 15.3 Mocking Strategy

| Subsystem | When to Mock | When to Use Real | Mock Implementation |
| --- | --- | --- | --- |
| [Dataverse] | [Unit tests, component tests] | [Integration tests] | [In-memory service via IoC] |
| [Authentication] | [All local tests] | [E2E browser tests] | [Mock auth provider] |
| [Power Automate flows] | [All tests except E2E] | [Manual E2E validation] | [Mock webhook handler] |

#### 15.4 Browser Tests (Playwright)

##### Smoke Tests (Run After Every Deploy)

| Test | URL/Route | Steps | Expected Result | Priority |
| --- | --- | --- | --- | --- |
| [App loads and authenticates] | [/] | [Navigate, wait for render] | [Landing page visible] | [Critical] |

##### Visual Regression Tests

| Page/Component | Viewport Sizes | Focus Areas |
| --- | --- | --- |
| [Dashboard] | [1280x768, 800x600] | [Chart rendering, card layout, responsive collapse] |

##### Accessibility Tests (Browser)

| Page | WCAG Criteria | Keyboard Navigation Check |
| --- | --- | --- |
| [All pages] | [2.1 AA] | [Tab order, focus indicators, screen reader landmarks] |

#### 15.5 Usability Tests (via Usability Engineer)

Define tasks for `usability-tasks/[app-name].md` — these will be run by the Usability Engineer agent.

| Task # | Label | Goal-Oriented Scenario | Persona | Covers Features |
| --- | --- | --- | --- | --- |
| 1 | [First impression] | [Open the app and describe what you think it does] | [End user] | [Navigation, IA] |
| 2 | [Create a record] | [You need to submit a new [record type]] | [End user] | [Forms, validation] |
| 3 | [Find and approve] | [You're a manager. Find a pending item and approve it] | [Manager] | [Search, approval flow] |

##### Usability Success Criteria

- All critical user journeys can be completed without assistance
- No task takes more than [N] minutes for a first-time user
- No critical or major severity findings in the usability report

#### 15.6 Large-Dataset and Edge-Case Tests

##### Volume Tests

| Scenario | Data Volume | Expected Behavior | Failure Threshold |
| --- | --- | --- | --- |
| [List view with many records] | [10,000+ records] | [Pagination works, page loads < 3s] | [> 5s load time] |
| [Dashboard aggregation] | [50,000+ records] | [Charts render, no timeout] | [Request timeout] |
| [Search/filter] | [100,000+ records] | [Results return < 2s] | [> 5s or timeout] |

##### Edge Cases

| Category | Scenario | Expected Behavior | Priority |
| --- | --- | --- | --- |
| [Empty state] | [No records exist] | [Helpful empty state message] | [High] |
| [Boundary values] | [Max-length text in all fields] | [Truncation or scroll, no overflow] | [High] |
| [Concurrency] | [Two users edit same record] | [Last-write-wins or conflict resolution] | [Medium] |
| [Network failure] | [API call fails mid-operation] | [Error toast, no data corruption] | [Critical] |
| [Session timeout] | [Token expires during form fill] | [Re-auth prompt, no data loss] | [High] |

##### Performance Budgets

| Metric | Target | Measurement Method |
| --- | --- | --- |
| [First meaningful paint] | [< 2s] | [Lighthouse / browser timing] |
| [List page load (1000 records)] | [< 3s] | [Network timing + render] |
| [Form submission round-trip] | [< 1s] | [API response time] |

#### 15.7 Quality Gates

| Gate | Criteria | Enforcement |
| --- | --- | --- |
| [Unit test coverage] | [> 80% line coverage on service layer] | [CI pipeline] |
| [Integration tests pass] | [All integration tests green] | [CI pipeline] |
| [Browser smoke tests] | [All smoke tests pass post-deploy] | [CD pipeline] |
| [Usability study] | [No critical findings] | [Pre-release gate] |
| [Performance budget] | [All metrics within budget] | [CI pipeline] |
| [Accessibility] | [No WCAG 2.1 AA violations] | [Automated + manual check] |

#### 15.8 Test Environment and Data Strategy

| Environment | Purpose | Data | Mocking |
| --- | --- | --- | --- |
| [Local dev] | [Unit + component tests] | [In-memory / fixture data] | [All external services mocked via IoC] |
| [Integration] | [Integration tests] | [Seeded test data in Dataverse/SQL] | [Only external third-party APIs mocked] |
| [Staging] | [Browser + usability tests] | [Realistic cloned dataset] | [None — all real services] |

### 16. ALM Strategy

> The ALM Engineer defines environment strategy, solution architecture, deployment pipeline,
> source control, and governance. Reference `powerplatform-alm` skill for best practices.

#### 16.1 Environment Topology

| Environment | Type | Purpose | Managed Environment | Security Group |
| --- | --- | --- | --- | --- |
| Dev | Sandbox | Active development, unmanaged solutions | No | [group] |
| Test | Sandbox | Integration testing, managed solution import | Yes | [group] |
| Production | Production | Live users, managed solutions only | Yes | [group] |

#### 16.2 Solution Architecture

| Solution Unique Name | Publisher | Prefix | Strategy | Version Policy |
| --- | --- | --- | --- | --- |
| [name] | [publisher] | [prefix] | [Single / Segmented / Modular] | [Major.Minor.Build.Revision — increment policy] |

**Managed Properties:** [Configured? Describe what downstream consumers can/cannot customize]

**Table Segmentation:** [If applicable, which tables are in which solution segments]

#### 16.3 Source Control

| Aspect | Choice | Details |
| --- | --- | --- |
| Repository | [Azure DevOps / GitHub] | [repo URL or name] |
| Binding strategy | [Environment binding / Solution binding] | [reason] |
| Branching strategy | [Trunk-based / Feature branches] | [branch naming convention] |
| Git integration | [Dataverse native Git / PAC CLI unpack] | [reason] |
| PR review policy | [Required / Optional] | [who reviews] |

#### 16.4 Deployment Pipeline

| Stage | Method | Approval Gate | Import Strategy |
| --- | --- | --- | --- |
| Dev → Test | [Power Platform Pipelines / Azure DevOps / GitHub Actions] | [Auto / Manual] | [Upgrade] |
| Test → Production | [Power Platform Pipelines / Azure DevOps / GitHub Actions] | [Manual — required] | [Upgrade] |

**Solution Checker:** [Enforced as quality gate? Block on critical violations?]

**Service Principal:** [Configured for unattended deployments? Y/N]

#### 16.5 Environment Variables and Connection References

| Variable/Reference | Type | Purpose | Current Value Removed Before Export? |
| --- | --- | --- | --- |
| [name] | [Env variable / Connection reference] | [purpose] | [Y/N] |

#### 16.6 Data Migration

| Data Category | Migration Method | Timing |
| --- | --- | --- |
| Reference/config data | [Configuration Migration tool / Excel] | [With solution import] |
| Transactional data | [N/A — created by users / Bulk import] | [Post-deployment] |

#### 16.7 Governance and Rollback

- **Rollback strategy:** [Redeploy previous version from pipeline history / Point-in-time restore / Manual]
- **Solution checker cadence:** [Every commit / Every PR / Every deployment]
- **Monitoring:** [Power Platform Admin Center / Azure Application Insights / Custom]
- **Unmanaged layer policy:** [No unmanaged customizations in non-dev environments — enforced how?]

### 17. Final Approval Gate

**Implementation can begin only when all are true:**

- [ ] Immutable decisions confirmed
- [ ] Existing asset reuse strategy approved
- [ ] Discovery questionnaire complete
- [ ] Wireframe links validated end-to-end
- [ ] Mermaid flows reviewed and approved
- [ ] Security model approved
- [ ] Test plan reviewed and approved (unit, integration, browser, usability, large-dataset)
- [ ] ALM strategy reviewed and approved (environments, solutions, pipelines, source control)
- [ ] Usability test tasks defined in `usability-tasks/[app-name].md`
- [ ] Quality gates defined with measurable criteria
- [ ] Build/deploy owner assigned
