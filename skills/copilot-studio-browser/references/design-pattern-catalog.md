# Design Pattern Catalog and Challenge Router

Use this reference to map any Copilot Studio challenge to a named, testable design pattern before building. Each pattern names the problem it solves, the intended contract, where to build it, and the reference that details it. If a request does not obviously fit a pattern, find the closest challenge row below and follow it to the owning reference.

Patterns are labeled with an evidence level: `Verified` (retained tenant run proved the mechanism), `Configured` (persisted configuration inspected), `Partial` (only part proven), or `Design` (a recommended composition that still requires project-specific execution). Do not relabel a `Design` pattern as `Verified` because a nearby example looks similar.

## How to Use This Catalog

1. State the challenge as a single sentence.
2. Find the closest row in the Challenge Router.
3. Open the named pattern and its owning reference.
4. Build the pattern's declared contract, not an ad hoc variation.
5. Add the pattern's declared tests, including the negative/no-effect case.
6. Record evidence in the lane the pattern requires.

## Challenge Router

| Challenge | Pattern | Owning reference | Evidence |
| --- | --- | --- | --- |
| The request mixes fixed rules and open reasoning | Deterministic Boundary Around Reasoning | [architecture](./architecture-and-design.md) | Design |
| A procedure could be knowledge, a tool, or a skill | Job-First Component Selection | [architecture](./architecture-and-design.md) | Design |
| A specialist domain is reused by several parents | Published Connected Agent | [architecture](./architecture-and-design.md) | Partial |
| Reasoning belongs to exactly one workflow | Inline Workflow Agent | [architecture](./architecture-and-design.md) | Configured |
| Users ask factual questions about static documents | Uploaded-File Knowledge | [file handling](./file-handling.md) | Design |
| Users ask about live, permission-trimmed files | OneDrive/SharePoint Knowledge | [file handling](./file-handling.md) | Design |
| A retrieval answer must be source-backed | Cited Retrieval with Forbidden-Source Negatives | [agent validation](./agent-validation.md) | Design |
| Invalid or unsafe input must cause zero effects | P01 Guarded Boundary | [error patterns](./error-handling-patterns.md) | Design |
| A required dependency is unavailable or unsafe to continue | P02 Fail Fast, Preserve Detail | [error patterns](./error-handling-patterns.md) | Verified |
| One known child failure has a valid fallback | P03 Local Recovery | [error patterns](./error-handling-patterns.md) | Verified |
| An optional unit failed but the process should continue | P04 Catch and Continue | [error patterns](./error-handling-patterns.md) | Verified |
| Cleanup and terminal telemetry must always run | P05 Always-Run Finalizer | [error patterns](./error-handling-patterns.md) | Verified |
| An agent needs a typed business failure, not a 5xx | P06 Controlled Result Envelope | [error patterns](./error-handling-patterns.md) | Verified |
| A partial write left inconsistent state | P07 Compensate and Rethrow | [error patterns](./error-handling-patterns.md) | Verified primitive |
| Work is withdrawn or superseded, not failed | P08 Intentional Cancellation | [error patterns](./error-handling-patterns.md) | Verified primitive |
| Only known-transient operations should retry | P09 Idempotent Bounded Retry | [error patterns](./error-handling-patterns.md) | Design |
| Human or long work cannot hold the caller | P10 Timeout to Pending | [human in the loop](./human-in-the-loop.md) | Partial |
| One bad item must not fail the whole batch | P11 Per-Item Bulkhead | [error patterns](./error-handling-patterns.md) | Design |
| Ambiguity or policy risk needs a person | P12 Human Escalation | [human in the loop](./human-in-the-loop.md) | Partial |
| Evidence spans several products | P13 Correlation Spine | [observability](./observability-and-debugging.md) | Design |
| Internal errors must not leak to users | P14 Safe Error Translation | [error patterns](./error-handling-patterns.md) | Verified |
| A file is larger than a message envelope | Identifier-and-URL File Transfer | [file handling](./file-handling.md) | Design |
| A small file must move to a connector exactly | Bounded Inline Byte Transfer | [file handling](./file-handling.md) | Configured |
| A generated document must reach a user | Store-Then-Authorized-Link | [file handling](./file-handling.md) | Design |
| A reviewer must submit a typed decision | Native Human Review | [human in the loop](./human-in-the-loop.md) | Verified |
| A custom card and rich responder metadata are required | Direct Teams Adaptive Card Wait | [human in the loop](./human-in-the-loop.md) | Verified |
| Concurrent runs must not double-effect | Versioned Changeset Claim | [error patterns](./error-handling-patterns.md) | Design |
| A crashed run must resume exactly once | Lease and Reconciler Recovery | [error patterns](./error-handling-patterns.md) | Design |
| A quality or latency claim is being made | Versioned Quantitative Dataset | [quantitative validation](./quantitative-validation.md) | Design |
| An agent must reach Teams / M365 Copilot | Staged Publication and Channel Gate | [M365 release](./m365-release.md) | Verified |
| An agent should call M365 Copilot for advanced work | M365 Copilot Node Delegation | [M365 release](./m365-release.md) | Partial |
| Any operation must be diagnosable | Four-Lane Observability | [observability](./observability-and-debugging.md) | Design |
| A design touches time, size, or count | Boundary-Checked Limit Budget | [limits and quotas](./limits-and-quotas.md) | Documented |

## Pattern Families

### Architecture Patterns

- **Deterministic Boundary Around Reasoning.** Validate types and required values, gate irreversible actions behind confirmation/human review, use strict structured output before deterministic branching or writes, persist durable state when work outlives a turn, and treat retries as unsafe until idempotent.
- **Job-First Component Selection.** Classify each requirement by the job it performs, not the noun in the request. A procedure document can be knowledge, a skill, or a skill plus file-retrieval tool depending on whether users ask facts or need step-by-step guidance.
- **Connected vs Inline Agent.** Publish a specialist only when it has a clear, nonoverlapping, reusable domain with its own release evidence; keep reasoning inline when it belongs to one workflow.

### Error-Handling Patterns

The 14 named patterns P01-P14 are the canonical failure-contract catalog. Choose the intended contract for each fallible action from [error handling patterns](./error-handling-patterns.md), then configure `Scope`, `Run After`, `Respond`, and `End` mechanics from [error handling](./error-handling.md).

### Durability and Concurrency Patterns

- **Versioned Changeset Claim.** For each claim, read version `v`, generate an opaque owner ID, and use a Dataverse changeset to create a unique event key `<correlation>|<claim-type>|<v+1>` and update the claimed state atomically. The unique event lets one contender win; the lease lets a reconciler recover an abandoned claim.
- **Lease and Reconciler Recovery.** Before every external effect, reread ownership and lease. A recurrence workflow recovers Queued-too-long, expired-lease, and ambiguous-delivery states by invoking the same claim routine directly, never by mutating a row to retrigger.
- **Staged Effect and Compensation.** Activate a business record only after required processing succeeds; compensate and remain failed when a required write creates inconsistency; mark ambiguous post-invocation states `unknown` and reconcile rather than blindly resend.

### File Patterns

- **Bounded Inline Byte Transfer** for small files with exact `{ name, contentBytes }` and digest verification.
- **Identifier-and-URL File Transfer** for anything near a message/connector envelope: pass a stable ID, expected size, media type, digest, and authorized retrieval URL.
- **Store-Then-Authorized-Link** for generated documents a user must download.
- **Metadata-First Connector Access** for Outlook/SharePoint/OneDrive/Dataverse: resolve identity, assert size/type, retrieve only within the boundary, verify digest, clean up.

### Human-in-the-Loop Patterns

- **Native Human Review** for standard typed decisions with minimal configuration.
- **Direct Teams Adaptive Card Wait** for custom card JSON and rich responder metadata.
- **Timeout to Pending** whenever human latency can exceed the synchronous caller budget: return pending, continue durably, notify, and let a later turn look up state. Never hold an agent tool open for ordinary human latency.

### Observability Patterns

- **Correlation Spine**, **Diagnostic Event Store**, and **Four-Lane Observability** from [observability](./observability-and-debugging.md). Build the evidence path with the feature, not after it fails.

## Anti-Patterns to Reject

- Treating overall `Succeeded` as proof the business operation succeeded.
- Holding a synchronous agent tool open for human latency or large-file transfer.
- Passing oversized inline bytes near a connector or message envelope.
- Trusting a visible timeout value without inspecting the compiled action.
- Retrying a non-idempotent write.
- Using one file boundary's limit to justify another.
- Relaying raw connector or model errors to end users.
- Certifying a quality/latency claim without a versioned dataset.

## Exit Criteria

- Every challenge in the design maps to a named pattern and its owning reference.
- Each pattern is built to its declared contract with its declared tests, including the negative case.
- Evidence is recorded in the lane the pattern requires.
- No anti-pattern remains in the design.
