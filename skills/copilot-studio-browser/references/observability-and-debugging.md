# Observability, Monitoring, and Debugging

Use this reference to make every agent and workflow diagnosable before it is built, and to diagnose one after it misbehaves. The core principle is that overall green status is never proof that the business operation succeeded. Design the evidence you will need, then read the exact surface that proves each claim.

The behavior below was verified in the new experience and is retained tenant evidence. Rerun the surfaces in the active tenant; layout and propagation timing are version- and tenant-dependent.

## The Four Evidence Lanes

Every nontrivial operation should be observable in four independent lanes. Do not use one lane to prove another.

| Lane | What it must show | What it cannot prove alone |
| --- | --- | --- |
| End user | Safe category, next action, retry guidance, correlation ID | That the internal operation actually succeeded |
| Agent maker trace | Tool-call count, input summary, output/error, retries, final answer | Destination state or per-node workflow detail |
| Workflow Activity | Run ID, overall status, first failed node, exact code, Scope/Catch/Finally/Respond/End statuses, per-node inputs/outputs | The user-visible result or cross-surface correlation |
| Operations / audit | Correlation ID, artifact version, duration, attempt, external effect state, sanitized failure fields | Nothing on its own until joined by correlation |

A friendly final agent answer does not override a failed assertion. A green run badge does not override a failed inner node. Always read the lane that owns the claim.

## What Each Surface Proves

| Surface | Proves | Does not prove | Freshness |
| --- | --- | --- | --- |
| Maker Preview trace | User prompt, tool card, tool input/output, latency, call count, final answer, no-call cases | Durable destination state; exact per-node workflow path | Immediate |
| Preview conversation history | Conversation ID lookup; Completed/Failed/In progress/Auth required/Input required | Full node detail; can be absent in some tenants | Near-immediate |
| Workflow Activity | Exact run identity, per-node inputs/outputs, branch state, duration, terminal status, End action vs overall status | End-user rendering; cross-product correlation without a shared key | Immediate to short delay |
| Workflow Monitor | Aggregate run and error trends after propagation | Immediate per-run truth; can be empty right after a successful run | Delayed |
| Agent Monitor / analytics | Published-session aggregates | Immediate single-run result; permissions limit detail | Delayed |
| Health Center | Design-time publishability issues | Runtime behavior of Catch, Finally, retries, or business validation | Design-time |
| Dataverse row/file readback | Exact persisted state, file bytes/digest, effect confirmation | That the workflow reported it correctly; read both | Immediate |

Treat exact Preview traces and Workflow Activity as the primary diagnostic sources. Use Monitor for aggregate trends only after propagation is measured. If a run is absent from Monitor, record `pending propagation`, not `zero runs` or `failed test`.

## The Correlation Spine (Pattern P13)

One opaque correlation ID, created at the first boundary and carried as a typed field through every result and telemetry record, is what makes cross-surface debugging possible.

Build rules:

1. Accept or generate a correlation ID before any side effect.
2. Pass it as a typed field, not only inside prose.
3. Return it in every controlled failure envelope and safe user message.
4. Store the workflow run ID, external effect IDs, and notification/message IDs beside it.
5. Keep secrets and personal data out of the ID; a raw tenant run ID is a poor user-facing support code.

Join key coverage to verify: agent tool card, Work Item / durable row, diagnostic events, document/child rows, review request/card, workflow run, and the safe user response should all carry the same correlation ID.

## The Diagnostic Event Store

For durable or multi-surface operations, write an append-oriented diagnostic event trail rather than relying on run history alone. A minimal event record:

- Correlation ID and a unique event key such as `<correlation>|<stage>|<attempt>` for idempotent claims.
- Pattern ID, event type, workflow name, artifact version, and node name.
- Severity, attempt, safe public code, sanitized internal code.
- External effect state (`none`, `confirmed`, `compensated`, `unknown`).
- Duration and UTC time.
- Redacted structured details, never secrets.

Use a unique alternate key on the event key so one run creates the event and a duplicate receives a conflict and follows the duplicate/cancellation path. Do not use a sequence number as the concurrency lock.

The internal diagnostic record and safe caller envelope are shown in [error handling patterns](./error-handling-patterns.md). Store internal fields only in an approved sink; return only safe fields to users and agents.

## Reading Activity Correctly

These are the most common misreadings:

- Overall `Succeeded` does not mean every child succeeded. A handled run can be green while Activity retains a failed child and an `ActionFailed` Scope diagnostic.
- Scope `Succeeded` can include a recovered failed child.
- An `End` action can show `Succeeded` while it sets the overall run to `Failed` or `Cancelled`. Inspect the End node inputs and the run status separately.
- An edge labeled `Branch skipped` does not prove the target node was skipped; the target can accept predecessor state `Skipped` and still run. Read the target node's own status.
- A handler can fail independently from the original action; preserve the first failure.
- A visible timeout value is configuration, not runtime proof; the compiled action can omit it.

## Full-Run Activity Checklist

For every diagnosed case, capture:

- Workflow name and stable ID.
- Run ID, displayed timestamp, duration, and overall status.
- Redacted trigger input and input fingerprint.
- First failed or unexpected node.
- Exact code/message and nonsecret connection identity.
- Try, item Scope, Catch, Finally, Respond, and End statuses.
- Every skipped node and its expected Run After condition.
- Tool-call count, workflow retry count, card output/error, and final agent answer.
- External effect IDs and verified effect state.
- User-visible code, next action, and correlation ID.

## Systematic Debugging Procedure

When a case misbehaves, work the cheapest falsifying check first:

1. Reproduce in a fresh maker Preview conversation with End user preview off and one correlation ID.
2. Expand the tool card. Record call count, input, output/error, and latency. Confirm no unexpected second call.
3. Open the exact Workflow Activity run by matching artifact, UTC window, and correlation input.
4. Find the first failed or unexpected node. Read its inputs, outputs, exact code, and status.
5. Separate the End action status from the overall run status.
6. Read every Skipped node against its Run After expectation.
7. Query the durable destination by correlation/alternate key. Confirm effect state and, for files, download and compare bytes/digest.
8. Only then open Monitor, and record propagation state rather than treating absence as failure.
9. Write the diagnosis against the specific lane that proved it. Do not generalize from a friendly answer.

## Node and Isolated Testing Caveats

- Isolated node tests may ignore visible upstream mocks. Accept cross-node propagation only from an approved full run.
- An untouched required Yes/No switch is unset, not `false`.
- Monaco expression fields can leave hidden suffixes while reporting `Valid`; clear the whole token field before reinsertion and verify the raw input in Activity.
- `workflow().run.name` for a runtime run ID must be validated in the active editor and matched to Activity; when unavailable, record the exact run ID after inspecting Activity and never fabricate it.

## Designing for Observability Up Front

Before building, decide:

1. The correlation ID shape and where it is created.
2. Which of the four lanes must show each outcome.
3. The safe public taxonomy and the internal diagnostic fields (see safe error translation, pattern P14).
4. The diagnostic events and their idempotent keys.
5. The exact evidence each test case must capture to pass, including what proves a no-effect case.
6. The propagation interval you will wait before reading Monitor.

An operation that cannot be observed in the right lane cannot be certified. Build the evidence path with the feature.

## Exit Criteria

- Every outcome is observable in the lane that owns it.
- A correlation ID joins agent, workflow, durable state, review, and safe response.
- Overall status is never used as proof of business success.
- Monitor absence is recorded as propagation lag, not failure.
- Each test case declares the exact evidence that makes it pass, including no-effect proof.
- Diagnostic events use idempotent keys and carry effect state.

## Current Sources

- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/authoring-activity-trace>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/preview-overview>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/preview-history>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/analytics-overview>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/flow-designer>
