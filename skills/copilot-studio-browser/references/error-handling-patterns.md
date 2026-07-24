# Error Handling Design Patterns

Use this catalog to choose an intentional failure contract for new Copilot Studio agents and workflows. Read [error handling](./error-handling.md) for the verified mechanics behind `Scope`, `Run After`, `Respond to the agent`, and `End`.

The patterns use five evidence labels:

- `Verified`: executed in the new-experience sandbox.
- `VerifiedPrimitive`: the underlying mechanism executed, but the full named composition still requires project-specific validation.
- `Configured`: persisted configuration was inspected, but the full behavior was not executed.
- `Partial`: only a declared subset of the runtime contract was executed.
- `Design`: a recommended composition of verified primitives that still requires project-specific execution.

Do not treat a green workflow run, a successful tool transport, or a friendly agent answer as proof that the business operation succeeded.

## Pattern Selection

| ID | Pattern | Goal | Best fit | Evidence |
| --- | --- | --- | --- | --- |
| P01 | Guarded Boundary | Reject invalid or unsafe input before side effects | Agent input, connector input, files, APIs | Design |
| P02 | Fail Fast, Preserve Detail | Stop on integrity or infrastructure failure | Corruption, authorization, impossible state | Verified |
| P03 | Local Recovery | Convert one failed child into a valid fallback | Optional parsing, enrichment, classification | Verified |
| P04 | Catch and Continue | Handle a failed unit while preserving diagnostics | Bounded workflow operation | Verified |
| P05 | Always-Run Finalizer | Execute cleanup and telemetry on every terminal path | Temporary state, correlation, cleanup | Verified |
| P06 | Controlled Result Envelope | Return a typed business failure to an agent | Agent-called workflow tools | Verified |
| P07 | Compensate and Rethrow | Undo partial effects, then keep the run failed | Multi-step writes and integrity failures | VerifiedPrimitive |
| P08 | Intentional Cancellation | End work without classifying it as a technical failure | Duplicate, superseded, rejected work | Verified |
| P09 | Idempotent Bounded Retry | Retry only transient, safe operations | 429, temporary 5xx, eventual consistency | Design |
| P10 | Timeout to Pending | Stop holding a synchronous caller and persist work | Human review and long-running work | Partial |
| P11 | Per-Item Bulkhead | Isolate one failed item from a batch | Loops, attachments, imports | Design |
| P12 | Human Escalation | Transfer uncertain or sensitive work with context | Low confidence and policy gates | Partial |
| P13 | Correlation Spine | Join user, agent, workflow, tool, and destination evidence | Every cross-surface operation | Design |
| P14 | Safe Error Translation | Give users useful errors without leaking internals | Agent replies and channel messages | Verified |

## Required Observability Contract

Apply this contract to every pattern. Store internal fields only in an approved telemetry sink; return only safe fields to users and agents.

### Safe caller envelope

```json
{
  "ok": false,
  "category": "dependency",
  "code": "INVENTORY_TEMPORARILY_UNAVAILABLE",
  "message": "Inventory could not be checked. Try again later or contact support with the correlation ID.",
  "retryable": true,
  "correlationId": "case-<id>",
  "nextAction": "retry_later"
}
```

### Internal diagnostic record

```json
{
  "correlationId": "case-<id>",
  "operation": "inventory_lookup",
  "workflowId": "<workflow-id>",
  "runId": "<run-id>",
  "failedNode": "Get inventory row",
  "platformCode": "<redacted-code>",
  "attempt": 1,
  "durationMs": 842,
  "externalEffectState": "none",
  "inputFingerprint": "sha256:<digest>",
  "occurredAtUtc": "<timestamp>"
}
```

### Four evidence lanes

| Lane | What must be visible | Do not rely on |
| --- | --- | --- |
| End user | Safe category, action, retry guidance, correlation ID | Raw connector text, stack traces, secrets |
| Agent maker trace | Tool-call count, input summary, output/error, retries, final answer | Final prose alone |
| Workflow Activity | Run ID, overall status, first failed node, exact code, Scope/Catch/Finally/Respond/End statuses | Overall green status alone |
| Operations | Correlation ID, artifact/version, duration, attempt, effect state, sanitized failure fields | Monitor aggregates as incident truth |

Monitor can lag or remain empty after successful Activity runs. Treat exact Preview traces and Workflow Activity as the primary diagnostic sources. Use Monitor for aggregate trends only after propagation is measured.

## P01 Guarded Boundary

**Goal:** Prevent predictable bad input, unsafe content, or unauthorized requests from reaching expensive or side-effecting actions.

**Description:** Validate required fields, formats, ranges, identity, permissions, and idempotency before the first external effect. Return a controlled validation result rather than allowing a downstream connector or Agent node to fail ambiguously.

**Practical examples:**

1. Validate that a case ID is present, normalized, and matches the expected pattern before calling Dataverse.
2. Validate a user-uploaded file name, MIME type, magic bytes, decoded size, and digest before extraction or storage.

**Build:**

1. Put deterministic validation immediately after the trigger.
2. Use Function, If/Else, or Switch nodes for exact checks.
3. Route invalid input to a response node with `ok = false`, category `validation`, a stable code, and safe remediation.
4. Route valid input into the side-effecting Scope.
5. Include a caller-supplied or generated correlation ID on both branches.

**Test:**

- Missing required value.
- Wrong type or malformed identifier.
- Boundary values below, at, and above the declared limit.
- A valid neighboring case that must reach the business action.
- Verify forbidden connectors and tools have zero calls on rejected cases.

**Observability:** Record the failed validation rule, safe input fingerprint, correlation ID, and zero external effects. The end user should see the exact field or policy category, not a connector error.

**Limitations and edge conditions:** Health Center does not prove semantic validation. Agent-generated validation can vary; use deterministic nodes for enforceable rules. Never trust file extensions or user-provided MIME alone.

## P02 Fail Fast, Preserve Detail

**Goal:** Stop immediately when continuing could corrupt data, violate authorization, or hide an infrastructure failure.

**Description:** Leave the technical failure unhandled inside the failing boundary so the Scope and overall run remain failed. Preserve exact diagnostics in Activity while translating only the safe minimum at an outer caller boundary.

**Practical examples:**

1. A malformed configuration record makes the workflow unable to determine the destination table.
2. A connector returns forbidden/unauthorized for a required write, so no fallback identity is permitted.

**Build:**

1. Place the required operation in a Try Scope.
2. Do not add an in-Scope recovery that turns the Scope green.
3. Keep success-only downstream actions on `Succeeded`.
4. Optionally add an outer logging Scope on `Failed` and `TimedOut`.
5. If cleanup is required, use P07, then `End` with `Failed`.

**Test:**

- Force a deterministic input-evaluation or Parse JSON failure.
- Verify the child and Scope are `Failed`.
- Verify success-only nodes are `Skipped`.
- Verify overall run is `Failed` unless an explicit outer contract changes it.
- From an agent caller, verify one tool failure and zero retries.

**Observability:** Workflow Activity must retain the precise failed child and code. The agent boundary may show only generic 5xx/HTTP 502, so return a correlation ID from a safe wrapper when possible and document that the inner Activity run is the diagnostic source.

**Limitations and edge conditions:** Unhandled agent-tool failures lose detail at the caller boundary. Do not expose raw internal messages to end users. A transport failure can occur after an external system accepted a request; record effect state as `unknown` until verified.

## P03 Local Recovery

**Goal:** Convert one known failure into a valid local fallback without failing the containing Scope.

**Description:** Put a recovery action immediately after the fallible child inside the same Scope and configure `Run After` for `Failed` and `TimedOut`. A successful recovery can change the aggregate Scope to `Succeeded`.

**Practical examples:**

1. Structured JSON parsing fails, so the workflow stores the original text and marks `parseQuality = fallback`.
2. Optional AI classification fails, so the workflow routes the item to `Other` and continues with deterministic handling.

**Build:**

1. Add a Scope around the fallible action.
2. Add the fallback action inside that Scope.
3. Open fallback `Settings` > `Run After`.
4. Select `Failed` and `TimedOut`, then clear `Succeeded`.
5. Emit explicit fields showing that fallback was used.
6. Keep an outer Catch only for failures the local recovery cannot handle.

**Test:**

- Happy path: primary action succeeds and fallback is skipped.
- Failure path: primary fails, fallback succeeds, Scope succeeds.
- Verify the outer Catch is skipped after successful local recovery.
- Make the fallback itself fail and verify the Scope remains failed.

**Observability:** Record primary status, fallback status, fallback reason, degraded-result flag, and correlation ID. User messaging should distinguish a degraded result from full success.

**Limitations and edge conditions:** A green Scope can contain a failed child. If downstream consumers require full fidelity, they must inspect the fallback flag rather than Scope status alone.

## P04 Catch and Continue

**Goal:** Handle a failed unit at its boundary while allowing the larger workflow to complete deliberately.

**Description:** Let the Try Scope remain failed, then run a separate Catch Scope on Try `Failed` and `TimedOut`. Catch performs bounded handling, creates a controlled outcome, and allows later processing to continue.

**Practical examples:**

1. A customer profile lookup fails, so the request is marked `manualReviewRequired` and the workflow continues to acknowledgment.
2. Optional document enrichment fails, so the original document is retained with an enrichment warning.

**Build:**

1. Add Try Scope and fallible actions.
2. Add Catch after Try.
3. Set Catch `Run After` to Try `Failed` and `TimedOut`.
4. In Catch, set typed error fields and perform only approved recovery work.
5. Add a merge step after happy and Catch paths if both should continue.
6. Ensure downstream business logic reads `ok` or status fields, not only transport success.

**Test:**

- Try success, Catch skipped, continuation succeeds.
- Try failure, Catch succeeds, continuation receives controlled fields.
- Catch failure and resulting aggregate status.
- Verify failed child diagnostics remain in Activity even when overall run succeeds.

**Observability:** Record first failed node, Catch action, controlled status, continuation path, and overall run separately. End users should receive the controlled status and correlation ID.

**Limitations and edge conditions:** An overall `Succeeded` run can still contain `ActionFailed`. Alerts based only on run status will miss handled failures; telemetry must count controlled failures separately.

## P05 Always-Run Finalizer

**Goal:** Run cleanup, correlation logging, and terminal bookkeeping whether Try or Catch succeeds, fails, times out, or is skipped.

**Description:** Put a Finally Scope after Catch and configure all four predecessor states: `Succeeded`, `Failed`, `TimedOut`, and `Skipped`.

**Practical examples:**

1. Delete transient sandbox or temporary storage artifacts after document transformation.
2. Write one terminal diagnostic record even when Catch was skipped on the happy path.

**Build:**

1. Add Finally after Catch.
2. Open `Settings` > `Run After` for Catch.
3. Select all four states.
4. Keep cleanup idempotent so reruns are safe.
5. Avoid overwriting the original failure fields when Finally itself fails.

**Test:**

- Try success, Catch skipped, Finally runs.
- Try failure, Catch success, Finally runs.
- Catch failure, Finally runs.
- Cleanup target already absent.
- Finally failure preserves the original failure correlation.

**Observability:** Record `originalOutcome`, `cleanupOutcome`, and `finalOutcome` separately. Do not let a cleanup error erase the first failed-node record.

**Limitations and edge conditions:** Finally is not magical; it can be skipped if Run After is incomplete and it can fail independently. There is no verified transaction rollback.

## P06 Controlled Result Envelope

**Goal:** Return a precise, machine-readable business failure from a workflow tool without turning it into a generic agent transport error.

**Description:** Configure `Respond to the agent` to run after the fallible Scope on both success and expected failure paths. Return a typed envelope such as `ok`, `code`, `message`, `retryable`, and `correlationId`.

**Practical examples:**

1. Inventory lookup fails temporarily and returns `ok=false`, `retryable=true`, with a safe next step.
2. A duplicate application is detected and returns `ok=false`, code `ALREADY_APPLIED`, without retrying or creating another row.

**Build:**

1. Use `When an agent calls the flow`.
2. Put the operation in a Scope.
3. Construct success and controlled-failure fields deterministically.
4. Configure `Respond to the agent` for the required Scope states.
5. Keep Asynchronous response off.
6. Publish only after approval and add the workflow as an agent tool.
7. In agent instructions, define `ok=false` as a business failure and prohibit undocumented retries.

**Test:**

- Exact success envelope.
- Exact controlled-failure envelope.
- One call and zero retries.
- Verify tool-card output independently from final agent prose.
- Verify the failed child and Scope remain visible in Activity.

**Observability:** The tool card should show exact typed output; Activity should show precise internal failure. Record both. The final agent answer can rephrase or omit fields, so do not use final prose as the machine contract.

**Limitations and edge conditions:** Workflow transport can be `Succeeded` while `ok=false`. In a measured 24-run benchmark, tool output was exact 24/24 but exact compact JSON survived in only 3/24 final agent answers.

## P07 Compensate and Rethrow

**Goal:** Undo known partial effects, then preserve a failed terminal state so callers and operations know the transaction did not complete.

**Description:** Catch the failure, execute idempotent compensation, run final telemetry, then use `End` with `Failed`, a stable code, and a safe message.

**Practical examples:**

1. A Dataverse row was created but file upload failed; delete or mark the row abandoned, then fail with `RESUME_UPLOAD_FAILED`.
2. A reservation was created but payment failed; cancel the reservation, verify cancellation, then fail the workflow.

**Build:**

1. Record each completed effect and its stable ID.
2. On failure, route to Catch.
3. Compensate only effects confirmed as completed.
4. Make compensation idempotent and record its outcome.
5. Run Finally for telemetry.
6. Add `End`, choose `Failed`, and set stable code/message.

**Test:**

- Failure before any effect: no compensation.
- Failure after first effect: one compensation.
- Compensation already completed: safe no-op.
- Compensation failure: preserve both original and compensation errors.
- Verify End action `Succeeded` while overall run is `Failed`.

**Observability:** Record effect IDs, effect state before compensation, compensation state, End code/message, and overall status. User messaging should say the operation failed and whether cleanup is confirmed or pending.

**Limitations and edge conditions:** Compensation is not atomic rollback. A timeout can leave effect state unknown. Verify the destination before repeating a write or compensation.

## P08 Intentional Cancellation

**Goal:** End work because it is no longer required or allowed, without labeling the outcome as an unexpected technical failure.

**Description:** Use `End` with `Cancelled` after recording a bounded business reason. Keep cancellation distinct from failure and success in downstream reporting.

**Practical examples:**

1. An idempotency key identifies a duplicate request already completed elsewhere.
2. A reviewer rejects a request and policy says no more processing is allowed.

**Build:**

1. Detect the cancellation condition deterministically.
2. Record category, reason, correlation ID, and effect state.
3. Run any required cleanup.
4. Add `End` with `Cancelled`.
5. Give the caller a safe business message before cancellation when the surface supports it.

**Test:**

- Duplicate before effects.
- Cancellation after reversible preparation.
- Verify End action succeeds and overall run is `Cancelled`.
- Verify downstream success-only actions are skipped.

**Observability:** Count cancellation separately from technical errors. Record who or what canceled, reason code, and completed effects.

**Limitations and edge conditions:** `Cancelled` hides End error fields in the current designer, although prior values can remain when switching back to Failed. Do not use cancellation to suppress genuine failures.

## P09 Idempotent Bounded Retry

**Goal:** Retry a transient failure without duplicating external effects or creating an infinite agent/tool loop.

**Description:** Classify retryability explicitly, cap attempts, apply backoff where supported, and require an idempotency key for any operation that can write.

**Practical examples:**

1. Retry a read-only connector call once after a 429 or temporary 503.
2. Poll for an eventually consistent file after create, using the destination item ID and a fixed attempt limit.

**Build:**

1. Define retryable codes and nonretryable codes.
2. Initialize `attempt = 0` and `maxAttempts`.
3. Run the operation inside a bounded loop or child workflow.
4. Increment attempt and record every failure.
5. Before retrying a write, query by idempotency key or stable destination ID.
6. Return a controlled result or fail fast after exhaustion.

**Test:**

- Transient failure then success.
- Exhausted attempts.
- Nonretryable authorization/validation failure with zero retry.
- Duplicate response after a write timeout.
- Verify exact call count in trace and Activity.

**Observability:** Record attempt number, delay, code, duration, effect state, and final decision. Agent instructions must prohibit their own retry unless the workflow marks the result retryable.

**Limitations and edge conditions:** No generic node-level retry policy or timeout-duration control was visible on the inspected new-experience nodes. Connector-native retries can still exist; inspect actual call counts. A write timeout does not prove the destination rejected the request.

## P10 Timeout to Pending

**Goal:** Avoid holding an agent's synchronous turn for human latency or long-running work.

**Description:** Persist a pending work item, return acknowledgment plus correlation ID, notify the user/reviewer, and let a later turn or polling client retrieve the terminal result.

**Practical examples:**

1. A human review cannot reliably complete inside the documented 100-second agent action limit.
2. Large document generation or external processing exceeds the synchronous caller budget.

**Build:**

1. Persist request state and correlation ID before waiting.
2. Return `pending` to the synchronous caller within budget.
3. Run review or processing in a durable workflow path.
4. Store terminal result and notify the user through an approved channel.
5. Provide a later lookup workflow or authorized status URL.
6. Define expiration, abandonment, and cleanup.

**Test:**

- Completion inside the caller budget.
- Completion beyond the caller budget.
- Duplicate callback.
- Expired request.
- Missing or stale correlation ID.
- Verify the original conversation is not falsely reported as resumed.

**Observability:** Record caller latency, workflow run, pending record ID, notification ID, reviewer response time, callback, and terminal status. End-user output must say pending rather than completed.

**Limitations and edge conditions:** `202 Accepted` plus `Location`, proactive notification, and authoring chat history do not prove durable re-entry into the original end-user conversation. A configured `PT10S` Human review timeout was observed not compiling into the executable webhook; runtime remained waiting for over an hour.

## P11 Per-Item Bulkhead

**Goal:** Prevent one bad item from failing or duplicating an entire batch.

**Description:** Give each loop item its own Scope, local result, correlation suffix, and optional quarantine record. Aggregate results after the loop.

**Practical examples:**

1. Process several email attachments while quarantining one unsupported or corrupted file.
2. Import candidate applications while one invalid row is recorded for manual correction.

**Build:**

1. Validate batch size before the loop.
2. Inside the loop, create an item correlation ID.
3. Put per-item work in a Scope.
4. Use local Catch to produce an item result.
5. Append success/failure metadata to an aggregate array.
6. After the loop, decide whether partial success is acceptable.
7. Persist quarantine data only to an approved destination.

**Test:**

- All items succeed.
- First, middle, and last item fail independently.
- Multiple failures.
- Duplicate item IDs.
- Verify successful items are processed once and failures retain exact indexes/IDs.

**Observability:** Record batch ID, item ID/index, per-item run status, effect state, and aggregate counts. End users should see `3 succeeded, 1 needs attention`, not a generic batch failure.

**Limitations and edge conditions:** Parallel execution and ordering behavior must be verified in the active designer. Quarantine writes are external effects. Large arrays can exceed payload limits.

## P12 Human Escalation

**Goal:** Route uncertainty, policy exceptions, or sensitive actions to a controlled human decision without losing diagnostic context.

**Description:** Escalate only on explicit criteria, send a minimal evidence package, persist state, and define timeout, first-response, and caller-deadline behavior.

**Practical examples:**

1. Agent confidence is below threshold or candidate identity is ambiguous.
2. Repeated authentication or permission failures require an administrator rather than more retries.

**Build:**

1. Define escalation conditions and forbidden automatic actions.
2. Persist correlation ID and safe case summary.
3. Choose native Human review, inline Agent assistance, or a Teams/Outlook connector card deliberately.
4. Define typed reviewer fields and first-response behavior.
5. Set a pending response for any synchronous caller.
6. Store decision, responder identity, response time, and next action.

**Test:**

- No-escalation neighboring case.
- Escalation delivery.
- First response and duplicate response.
- Late response.
- Reviewer unavailable or unauthorized.
- Verify workflow resumption separately from card submission.

**Observability:** Correlate agent trace, workflow run, external card/message ID, reviewer response, and post-submit state. A delivered or submitted card is not proof that the original agent turn resumed.

**Limitations and edge conditions:** Sending a card is an external effect. Inline Agent assistance callback failed to resume in one workflow-agents channel. Native timeout enforcement was defective in the observed tenant.

## P13 Correlation Spine

**Goal:** Make one failure traceable across the user message, agent trace, workflow Activity, human review, and external destination.

**Description:** Create or accept one opaque correlation ID at the first boundary and carry it through every typed input, result, telemetry record, and safe user message.

**Practical examples:**

1. Correlate an agent tool card with the exact Workflow Activity run and Dataverse record.
2. Correlate an uploaded file digest with its storage row, transformation run, and downloaded result.

**Build:**

1. Accept a caller correlation ID or generate one before side effects.
2. Pass it as a typed field, never only in prose.
3. Include it in controlled result envelopes.
4. Record workflow and external IDs beside it.
5. Return it in safe failure messages.
6. Never use a secret, email address, or raw document name as the correlation ID.

**Test:**

- Happy and failure paths preserve the same ID.
- Nested workflow or connected-agent call.
- Retry preserves operation ID but increments attempt.
- Duplicate request resolves to the same idempotency record.

**Observability:** This pattern is the observability join key. Store artifact version, conversation ID when available, run ID, node, tool call, external record/message ID, and effect state.

**Limitations and edge conditions:** Preview History and Monitor can be unavailable or delayed. Correlation does not replace redaction. Do not expose tenant-local run IDs as the only user support code if channels cannot retain them.

## P14 Safe Error Translation

**Goal:** Turn internal failures into stable, actionable, nonsecret user messages while preserving full internal diagnostics.

**Description:** Map platform and connector errors to a controlled taxonomy at the caller boundary. Never fabricate success and never forward raw stack traces, payloads, or credentials.

**Practical examples:**

1. Map a generic workflow-tool HTTP 502 to `SERVICE_TEMPORARILY_UNAVAILABLE` plus correlation ID and support guidance.
2. Map Dataverse duplicate-key detail to `ALREADY_EXISTS` without exposing table schema or internal GUIDs.

**Build:**

1. Define categories: validation, authorization, not-found, conflict, dependency, timeout, integrity, and unknown.
2. Map known internal codes to stable public codes.
3. Default unknown errors to a safe generic message.
4. Store the raw/sanitized diagnostic internally with correlation ID.
5. In agent instructions, require visible code/message and prohibit invented explanations.

**Test:**

- Every known category.
- Unknown error.
- Message containing secrets or personal data.
- Multi-language/channel rendering.
- Verify the final answer does not claim success after a failed tool card.

**Observability:** Compare three artifacts: raw Workflow Activity error, translated tool output, and final end-user response. Record any fidelity loss between tool card and final prose.

**Limitations and edge conditions:** The agent can paraphrase structured output. Use a deterministic UI or downstream consumer for machine-critical error contracts. Localization must preserve stable codes and correlation IDs.

## Build Recipe: Canonical Try/Catch/Finally Workflow

```text
Trigger
  -> Guard
  -> Try Scope
       -> Fallible action
       -> Optional local recovery [Failed, TimedOut]
  -> Catch Scope [Try Failed, TimedOut]
       -> Translate error
       -> Compensate or construct controlled result
  -> Finally Scope [Catch Succeeded, Failed, TimedOut, Skipped]
       -> Write correlation telemetry
       -> Cleanup
  -> Respond or End
```

1. Add `Scope` from the workflow node picker.
2. Put side-effecting actions in Try.
3. Add Catch after Try and configure `Run After` for `Failed` and `TimedOut`.
4. Add Finally after Catch and select all four terminal states.
5. Choose one terminal contract:
   - `Respond to the agent` with a controlled result.
   - `End` with `Failed` after compensation.
   - `End` with `Cancelled` for intentional business cancellation.
6. Save and reopen each node's Settings to prove Run After persisted.
7. Resolve Health Center errors, but do not treat Health Center as runtime validation.

## Test Recipe: Full Failure Matrix

For each pattern run the smallest synthetic matrix that proves routing and visibility:

| Case | Assertions |
| --- | --- |
| Happy | Correct output; Catch skipped; Finally runs when required; zero unintended effects |
| Validation | Guard rejects; business action has zero calls; safe code and correlation returned |
| Known failure | Correct handler; exact controlled output; internal failed node retained |
| Unknown failure | Safe generic caller message; raw diagnostic retained internally |
| Handler failure | Original and handler errors both preserved |
| Timeout | Actual `TimedOut` status, not elapsed-time inference |
| Retry | Exact attempt count; idempotency proof; no duplicate effect |
| Cancellation | End action succeeds; overall run canceled |
| Rethrow | Cleanup verified; End action succeeds; overall run failed |
| Channel | Same safe code/correlation in Preview and each released channel |

For every full workflow run capture:

- Artifact name/version and stable workflow ID.
- Run ID, displayed timestamp, duration, and overall status.
- Redacted trigger input and input fingerprint.
- First failed or unexpected node, exact code/message, and connection display identity.
- Scope, Catch, Finally, Respond, and End statuses.
- Every skipped node and expected Run After condition.
- Tool-call count, retry count, card output/error, and final agent answer.
- External effect IDs and verified effect state.
- User-visible message and correlation ID.

## Operational Alerting Rules

Use a durable telemetry destination only after connection, retention, and data-classification approval. At minimum alert on:

- Unhandled workflow `Failed` or unexpected `Cancelled`.
- Controlled result with `ok=false` above the declared rate threshold.
- Catch or local fallback rate above baseline.
- Retry exhaustion.
- Unknown effect state after timeout.
- Human review pending beyond its business deadline.
- Finalizer or compensation failure.
- Agent final answer claiming success when the tool card failed or returned `ok=false`.

Do not alert solely from Monitor's unavailable or delayed aggregate values. Reconcile alerts with exact Activity runs.

## Pattern Exit Criteria

A pattern is implemented only when:

- Its goal and failure taxonomy are explicit.
- At least two practical journeys have expected outcomes.
- Happy, failure, handler-failure, and edge cases have executable assertions.
- End-user, agent-trace, Activity, and operations visibility are defined.
- Correlation and redaction rules are enforced.
- Retry and compensation are idempotent where applicable.
- External effects are verified, not inferred.
- Limitations and tenant-specific behavior are recorded.
