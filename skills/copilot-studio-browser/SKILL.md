---
name: copilot-studio-browser
description: 'Browser and portal automation for the new Microsoft Copilot Studio experience: design, build, configure, test, publish, monitor, and repair agents and workflows live in the tenant, and validate them with evidence such as screenshots, traces, and run history. Use for live portal work, agent architecture, component selection, knowledge, tools, skills, connected agents, memory, file upload/analysis/output, workflows, errors, HITL, Adaptive Cards, evaluation, quantitative testing, reproducible teaching labs, channels, governance, release, screenshots and visual verification, or anything the SDK/CLI cannot do (first-time interactive connection auth, OAuth consent, portal-only settings). When migrating an existing classic agent, topics, or flows, rebuild and validate them in the new experience. For code-first (SDK-first) authoring from source control via pac copilot, the Dataverse Web API, or the Dataverse MCP, use the copilot-studio-sdk-agents and copilot-studio-sdk-workflows skills instead.'
argument-hint: 'Describe the agent or workflow, environment, users, data, tools, test cases, and intended channels'
user-invocable: true
---

# Copilot Studio Browser Operations

Turn a plain-language Copilot Studio request into inspected, configured, tested, and, when approved, published artifacts in the new agent and workflow experiences. This skill is the authoritative guide for building in the new experience through portal browser automation.

## Product Baseline

Microsoft labeled the new agent experience a `production-ready preview` and the new workflow experience a `public preview` not intended for production use. Recheck current vendor status and tenant notices before planning release. A vendor maturity label is not release-readiness evidence: apply the declared test contract and [quantitative validation](./references/quantitative-validation.md). Some capabilities remain unavailable or tenant-dependent. Agents and workflows created in the new experience cannot be converted to the classic experience.

Use `https://copilotstudio.preview.microsoft.com` for the new experience. The production host can expose overlapping labels and partial preview components while routing creation into classic agents or agent flows.

Use visible labels and current tenant behavior as the source of truth. The procedures in this skill are a verified baseline, not a license to force stale selectors or assumptions.

## Operating Contract

1. Use a persistent Playwright browser profile and reuse the current page when possible.
2. Verify the hostname is `copilotstudio.preview.microsoft.com`, then open the bottom-left environment picker and explicitly select the intended environment before changing anything.
3. Never request, read, type, store, or relay passwords, MFA codes, recovery codes, API keys, tokens, browser secrets, or CAPTCHA answers. The user completes those directly in the browser.
4. Reuse or repair an authoritative matching artifact. Do not create duplicates merely because search or loading is inconvenient.
5. Make one bounded change, save it, and verify the visible persisted result before continuing.
6. Before an agent's first save, verify its name, primary language, solution, and schema name. The first save locks key identity fields.
7. Use sandbox environments, controlled identities, synthetic data, and nonproduction destinations unless the user explicitly authorizes another scope.
8. Pause for explicit approval immediately before any action that publishes, submits for approval, changes organization access, installs a channel app, sends a message or request, writes or deletes external data, invokes a side-effecting tool, or starts a live workflow run.
9. Treat Preview, evaluation, node tests, and full workflow tests as potentially side-effecting when tools or connectors can write. A test label does not make an operation harmless.
10. Do not claim completion from a toast. Verify the owning page, stable artifact identity, terminal state, and observable result.

## Enterprise-Grade Authoring Defaults

Every artifact you build is enterprise-grade by default, not on request. Before saving any workflow, tool, or agent that performs a fallible or side-effecting action, apply all five defaults and record which ones apply. If a default is deliberately omitted, state why.

1. **Failure contract.** Map every fallible action to a named pattern in [design pattern catalog](./references/design-pattern-catalog.md) and configure it with [error handling](./references/error-handling.md). No action that can fail may rely on the implicit happy path. Agent-called tools return a typed controlled result (P06), never a raw 5xx, and translate internal errors safely (P14).
2. **Limit budget.** Check every time, size, and count the design touches against [limits and quotas](./references/limits-and-quotas.md). Budget agent-tool round trips under the synchronous window, pass identifiers/URLs instead of oversized inline bytes, and add a below/at/above boundary test for each limit relied on.
3. **Observability.** Give every operation a correlation ID and make each outcome provable in the owning lane per [observability and debugging](./references/observability-and-debugging.md). Overall `Succeeded` is never proof of business success. Write diagnostic events with idempotent keys and effect state for durable operations.
4. **Idempotency and durability.** Treat retries as unsafe until the operation is idempotent. Use a versioned changeset claim for concurrent writes, persist durable state when work can outlive a turn, and return `pending` rather than holding a caller open for human or long-running work.
5. **Negative-case testing.** Every capability ships with its no-call / no-effect case proven, not only its happy path. A friendly final answer never overrides a failed assertion.

When a request does not obviously fit a pattern, route it through the [design pattern catalog](./references/design-pattern-catalog.md) challenge router before building.

## Progress Disclosure

Keep the user informed without narrating hidden reasoning:

- Start with the current phase, artifact, active environment, and next concrete check.
- Maintain a short phase checklist for work spanning more than one artifact or channel.
- After three to five browser operations or about 30 seconds, report what changed, what evidence passed, and what comes next.
- Report immediately at every phase transition, failed invariant, unexpected page, changed environment, or user-controlled gate.
- Before a gate, state the exact action, the account or connection that performs it, the external effect, and how success will be verified.
- When recovering, state the failed invariant and the smallest repair being attempted.
- Distinguish `Drafted`, `Saved`, `Published`, `Connected`, `Installed`, `Submitted`, `Approved`, `Triggered`, and `Completed`.

## Load References Progressively

Always read [preflight and safety](./references/preflight-and-safety.md) before opening or changing Copilot Studio. Then load only the references needed for the requested scope:

- Persistent browser setup, sign-in, page inspection, uploads, and save verification: [browser operation](./references/browser-operation.md)
- New agent creation and Build components: [agent authoring](./references/agent-authoring.md)
- Agent/workflow partitioning and instructions-versus-knowledge-versus-tools-versus-skills: [architecture and design](./references/architecture-and-design.md)
- Preview, activity trace, history, Evaluate, sharing, and Monitor: [agent validation](./references/agent-validation.md)
- Create, run, review, compare, and improve agents with the Evaluate tab, the user-profile gate, and where the quality score cannot be trusted: [evaluations](./references/evaluations.md)
- Versioned datasets, routing matrices, model comparisons, latency, and release thresholds: [quantitative validation](./references/quantitative-validation.md)
- Workflow design, AI nodes, human review, testing, publishing, and agent tools: [workflows](./references/workflows.md)
- Chat uploads, code interpreter, sandbox files, generated downloads, workflow file contracts, email attachments, Dataverse file columns, SharePoint, OneDrive, and measured size limits: [file handling](./references/file-handling.md)
- Error-pattern selection, practical examples, build/test recipes, observability contracts, and edge conditions: [error handling patterns](./references/error-handling-patterns.md)
- Map any challenge to a named, testable pattern across architecture, errors, files, HITL, durability, and observability: [design pattern catalog](./references/design-pattern-catalog.md)
- Every timeout, file size, message envelope, quota, and count boundary in one place: [limits and quotas](./references/limits-and-quotas.md)
- Four evidence lanes, correlation spine, diagnostic events, reading Activity correctly, and a debugging procedure: [observability and debugging](./references/observability-and-debugging.md)
- Out-of-box components, scripting surfaces, verified-vs-design coverage, and per-component test plans: [component and scripting catalog](./references/component-and-scripting-catalog.md)
- Workflow and agent-tool mechanics, Scope, Run After, try/catch/finally, controlled results, and rethrow: [error handling](./references/error-handling.md)
- Human review, Outlook/Teams cards, inline-Agent assistance, agent-driven review, and Adaptive Card connectors: [human in the loop](./references/human-in-the-loop.md)
- Teams and Microsoft 365 Copilot release: [Microsoft 365 release](./references/m365-release.md)
- Rebuilding an existing classic agent, topics, or flows in the new experience: [classic migration](./references/classic-migration.md)
- Failures, evidence, artifact states, and handoff: [recovery and evidence](./references/recovery-and-evidence.md)
- A repeatable run record: copy the sections from [execution record template](./assets/execution-record-template.md) into the workspace runbook

## Procedure

### 1. Translate the Request into an Artifact Contract

Derive as much as possible from the request and existing portal state. Ask one compact set of questions only for facts that cannot be discovered safely:

- Sandbox or production scope, tenant, and Power Platform environment
- New agent, new workflow, or both
- Artifact names, owners, solution, schema prefix/name, primary language, and intended lifecycle
- Agent purpose, boundaries, instructions, model constraints, knowledge, Microsoft IQ sources, memory, tools, skills, and connected agents
- Workflow trigger, inputs, outputs, nodes, branches, connection identities, human reviewers, timeout expectations, and destinations
- File sources, formats, exact byte sizes, expected transformations, storage lifetime, output/download contract, connector identities, and cleanup
- Controlled test identities, inboxes, source records, test cases, and expected outcomes
- Intended channels, audience, installation scope, and whether organization catalog submission is requested

Create an artifact register with expected name, type, stable ID or URL when known, environment, owner, state, and evidence. For each matching artifact choose:

- `Reuse`: identity, ownership, scope, and configuration satisfy the contract.
- `Repair`: one authoritative artifact has bounded mismatches and no unknown consumers are endangered.
- `Create`: no authoritative match exists or a new version is safer.
- `Stop`: identity, ownership, environment, connection, data classification, or duplicate authority is uncertain.

Before choosing components, follow [architecture and design](./references/architecture-and-design.md). Classify every requirement as global behavior, searchable facts, live/deterministic execution, reusable procedure, process-local reasoning, reusable specialist, or fixed workflow. Record the chosen component and rejected alternatives.

### 2. Establish the Browser Session and Run Preflight

Follow [browser operation](./references/browser-operation.md), then [preflight and safety](./references/preflight-and-safety.md).

Do not construct anything until these invariants pass:

- The active host is `copilotstudio.preview.microsoft.com`.
- The active tenant, Power Platform environment, and account match the contract.
- The `New experience` state is visible and intentional.
- Required licenses, feature flags, DLP policy, model permissions, connections, controlled users, and source data are available.
- Existing artifacts and naming collisions have been inventoried.
- The user understands the preview maturity and nonconvertibility of new-experience artifacts.

### 3. Build or Repair the Agent

Follow [agent authoring](./references/agent-authoring.md).

1. Confirm name, language, solution, and schema name before the first save.
2. Configure identity and instructions with explicit scope, refusal, clarification, confirmation, escalation, and tool-use boundaries.
3. Add one component at a time: model, Microsoft IQ, skills, tools, knowledge, connected agents, and memory.
4. Verify each connection identity and each component's visible saved state.
5. Configure settings for AI behavior, safety and access, authentication, greeting, and suggested prompts.
6. Save, reload or reopen the agent, and compare the persisted Build surface with the artifact register.

Do not publish an agent merely to unlock a later step without first completing Preview checks. If a connected agent is required, publish and expose the specialist only through its own approved release phase.

### 4. Build or Repair the Workflow

Follow [workflows](./references/workflows.md).

1. Select the intended trigger and define typed inputs before downstream actions.
2. Add and validate one step at a time.
3. Prefer deterministic workflow nodes for fixed business rules. Use Agent, Microsoft 365 Copilot, or Classify nodes only where semantic reasoning is required.
4. Verify every dynamic-content mapping against its source step and type.
5. Wire every branch, including Classify `Other`, and define bounded failure or human-review paths.
6. For fallible actions, select a named contract from [error handling patterns](./references/error-handling-patterns.md), then use [error handling](./references/error-handling.md) to configure Scope, `Run After`, Respond, and End mechanics deliberately.
7. For reviewer interaction or automatic escalation, follow [human in the loop](./references/human-in-the-loop.md): choose native Human review, inline-Agent assistance, an agent-called review workflow, or a connector card deliberately.
8. Resolve every Health center error before publication.
9. Save and reopen the workflow before testing or publishing.

### 5. Validate the Agent and Workflow

Follow [agent validation](./references/agent-validation.md) and the testing section in [workflows](./references/workflows.md).

Use the cheapest check that can falsify the current assumption:

1. Run read-only Preview cases with maker trace enabled.
2. Verify expected and rejection paths, correct knowledge attribution, tool selection, input values, and absence of unintended tool calls.
3. Run a repeatable evaluation set when quality across cases matters.
4. Test individual workflow nodes with mock inputs when doing so has no unapproved external effect.
5. Request approval before any side-effecting node test or full workflow test.
6. For a full run, verify the Activity state, every executed branch, node inputs and outputs, external result, and terminal status.
7. For failure paths, verify inner action, Scope, Catch, Finally, Respond, and End statuses separately; overall `Succeeded` can coexist with failed inner nodes.
8. For agent-tool workflows, test controlled and unhandled failures from the calling agent and verify call count, retries, caller-visible error or result, and the exact workflow Activity run.
9. For HITL, verify no-call routing, delivery identity, `Waiting`, submitted values, post-submit card state, resumed workflow output, caller deadline, and absence of duplicate requests.
10. For files, follow [file handling](./references/file-handling.md): verify exact bytes and digest at every boundary, test below/at/above limits, distinguish inline bytes from durable IDs/URLs, and prove download/open behavior.

When quality, routing, latency, cost, or reliability matters, follow [quantitative validation](./references/quantitative-validation.md). Name the dataset/version, case count, repetitions, user profiles, models, channels, thresholds, hard assertions, and statistical summaries before execution. Do not use `passes`, `fast`, `reliable`, `near-real-time`, or `works` without the declared measurement.

### 6. Publish and Distribute

Publishing and distribution are separate gates. Follow [Microsoft 365 release](./references/m365-release.md) when Teams or Microsoft 365 Copilot is in scope.

1. Present the final artifact summary, test evidence, connection identities, audience, data boundaries, and known limitations.
2. Obtain approval to publish the agent or workflow.
3. Verify `Published` on the owning page.
4. Obtain separate approval to add a channel, install the agent, share access, or submit it for admin approval.
5. Install privately first and test with a controlled account before broader distribution.
6. Verify the intended store/catalog state and end-user behavior. Do not confuse access permission with discoverability.

### 7. Record and Handoff

Follow [recovery and evidence](./references/recovery-and-evidence.md).

- Record artifact names and IDs, environment, owners, connections by nonsecret display identity, versions, states, approvals, and terminal evidence.
- Record what remains draft, published, installed, pending approval, or unavailable.
- Record preview limitations and any tenant-specific labels that differed from this baseline.
- Provide a cleanup path for test records, files, messages, connections, installations, sharing, and published artifacts.

## Human Checkpoints

| Action | Automation behavior |
| --- | --- |
| Navigation, inspection, draft editing, safe uploads, saves, reloads, and read-only validation | Perform automatically |
| Password, MFA, CAPTCHA, recovery, account creation, legal terms, or secret display | User completes directly in the browser |
| OAuth or connector consent | Explain identity, requested access, and effect; user reviews and accepts or denies |
| First save with unresolved language, solution, or schema identity | Stop and resolve identity before saving |
| Preview or evaluation that can invoke a write tool | Present cases, connection identity, and possible effects; obtain approval |
| Side-effecting node test or any full workflow test | Present inputs and effects; obtain approval |
| Agent or workflow publication | Present release evidence and obtain approval |
| Channel connection, private install, sharing, organization access, or admin submission | Obtain separate approval for each requested scope change |
| Sending mail, Teams messages, review requests, or external writes | Present exact recipients/destination and payload summary; obtain approval |
| Destructive cleanup, disconnect, unpublish, access removal, or memory deletion | List exact targets and obtain approval |

## Completion Criteria

The task is complete only when every requested artifact meets its terminal checks:

- Agent draft: correct identity, instructions, components, settings, saved state, and expected authentication
- Agent validation: every Preview or evaluation case meets its declared response, citation, routing, forbidden-call, and no-write assertions with trace evidence
- Quantitative validation: fixed dataset/version, sample size, repetitions, routing/error counts, p50/p95 latency, thresholds, and hard assertions are recorded when quality claims are made
- Workflow draft: correct trigger, typed mappings, branches, connections, error boundaries, zero Health center errors, and saved graph
- Workflow validation: approved happy and failure tests show expected path, inner and aggregate statuses, outputs, external result, and terminal Activity status
- Agent-tool error contract: controlled failures return typed results; unhandled failures and retry rules are explicit and caller-tested
- Human review: exact reviewer/channel/card, waiting state, first response, timeout path, downstream output, and caller callback behavior are verified
- File handling: type, exact size, digest, source identity, transfer encoding, model/tool boundary, durable storage, download behavior, limits, failure path, and cleanup are verified
- Publication: exact version and owning page show `Published`
- Microsoft 365 release: the exact published version opens after private installation, every intended channel meets the same hard assertions, and requested catalog or approval state is verified; a medium-risk readiness claim also meets the 30-case, two-user gate in [quantitative validation](./references/quantitative-validation.md)
- Runbook: artifact register, approvals, evidence, unresolved limitations, and cleanup instructions are current

## Migrating From Classic

When a request involves an existing classic agent, topics, or agent flows, treat migration as a rebuild in the new experience, not an automatic conversion:

1. Load [classic migration](./references/classic-migration.md).
2. Inventory the classic source and map each construct to a modern component by the job it performs.
3. Present one migration plan and obtain approval before building.
4. Rebuild, rebind connections to dedicated identities, and validate each component against the classic baseline.
5. Rerun the end-to-end user journeys in the new experience before declaring migration complete.
