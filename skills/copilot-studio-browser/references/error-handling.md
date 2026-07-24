# Error Handling for Workflows and Agents

Use this reference when a workflow or agent tool must recover, continue, cancel, or deliberately fail after a runtime error. Select the intended contract first from [error handling design patterns](./error-handling-patterns.md), which provides named patterns, examples, build/test recipes, observability lanes, and edge conditions. The behavior below was verified in the new workflow preview. Microsoft Learn does not yet define `Scope`, `Run After`, retry policy, or aggregate failure semantics for this experience, so treat the active tenant and full Activity runs as the runtime source of truth.

## Status Model

Every downstream action starts with `Run After` configured for its immediate predecessor. The available predecessor states are:

- `Succeeded`
- `Failed`
- `TimedOut`
- `Skipped`

`Succeeded` is checked by default. Selected states are alternatives for that predecessor. At least one state must remain selected; in the verified designer, clearing the only checked state did not persist. For a failure-only handler, check `Failed` and `TimedOut` first, then clear `Succeeded`.

Configure an ordinary action or Scope:

1. Select the downstream node.
2. Open `...` > `Settings`.
3. Expand `Run After`.
4. Verify the displayed predecessor is the intended node or Scope.
5. Select the exact terminal states that should allow this node to run.
6. Save, reopen Settings, and verify the checkboxes persisted.

Do not infer continuation from the line between nodes. In Activity, an edge can say `Branch skipped` while its target action still runs because that action accepts predecessor state `Skipped`. Read the target node's own status.

## Scope Semantics

Add a Scope from a node's `+` menu by selecting `Scope`. The picker describes it as `Group actions together with shared error handling`; its panel says downstream actions can check the Scope's status.

Use Scopes to establish an error boundary around actions that should be handled as one unit:

```text
Start
  -> Try Scope
       -> business action
  -> Catch action or Scope
  -> Finally action or Scope
```

Recommended continuation settings:

| Block | Predecessor | Run After |
| --- | --- | --- |
| Try | Start or prior block | `Succeeded` |
| Catch | Try Scope | `Failed`, `TimedOut` |
| Finally | Catch | `Succeeded`, `Failed`, `TimedOut`, `Skipped` |

The verified runtime behavior is more precise than the Scope panel's statement that any failed child marks the whole Scope failed:

- A child failure with no successful in-Scope recovery left the Scope `Failed`.
- A recovery action inside the same Scope, configured for the child's `Failed`/`TimedOut` states, ran successfully and changed the Scope aggregate to `Succeeded`.
- A failure-only child recovery was `Skipped` on the happy path, and that skipped child did not fail the Scope.
- An outer Catch configured for Scope `Failed`/`TimedOut` ran only when the Scope failure remained unhandled.

Therefore, place recovery inside a Scope when it should convert that Scope into success. Place Catch after the Scope when the Scope must remain failed long enough to trigger an outer error boundary.

## Try, Catch, Finally, and Rethrow

### Handle and Continue

Use this pattern when recovery is the intended successful outcome:

1. Put fallible actions in a Try Scope.
2. Add Catch after the Scope.
3. Configure Catch for `Failed` and `TimedOut` only.
4. Perform bounded compensation, logging, or construction of a controlled result.
5. Add Finally after Catch and enable all four predecessor states when cleanup must always execute.

A handled run can be `Succeeded` overall while Activity still contains failed child nodes and an `ActionFailed` Scope diagnostic. Overall green status is not proof that every action succeeded.

### Recover Inside the Scope

Use an in-Scope handler when one failed child can be converted into a valid fallback:

1. Add the recovery action immediately after the fallible child, inside the same Scope.
2. Configure it for the child states `Failed` and `TimedOut`.
3. Keep its fallback output explicit and typed.
4. Test both the failure path and the happy path.

In the verified runtime, a failed Parse JSON or Agent action followed by a successful in-Scope recovery produced Scope `Succeeded`; the outer failure-only Catch was then `Skipped`.

### Deliberately Fail or Cancel After Cleanup

Add the built-in `End` action when cleanup should run but the caller must still receive a non-success terminal workflow state.

`End` exposes `Run status` values:

- `Succeeded`
- `Cancelled`
- `Failed`

Selecting `Failed` exposes `Error code` and `Error message`. Selecting `Cancelled` hides those fields but preserved their prior values in the verified designer when `Failed` was selected again.

Important runtime distinction:

- The End action itself can show `Succeeded` because it executed correctly.
- The overall workflow state is the configured End status, such as `Failed` or `Cancelled`.
- Custom End code and message appear in End's Activity inputs and run details.
- The run-list summary can still highlight an earlier failed action instead of the custom End error, so inspect both the End node and the run status.

Use `Failed` to rethrow after compensation. Use `Cancelled` only when cancellation is the intended business terminal state, not as a substitute for an unexpected failure.

## Agent Nodes Inside Workflows

Wrap Agent nodes in a Scope when their failure must drive a deterministic recovery path.

Observed behavior for an existing published Agent node:

- Its `...` > `Settings` opened `Agent settings` for moderation, not the generic `Run After`, Security, and Tracking panel used by Function actions.
- A downstream Function action could still configure `Run After` against the Agent node.
- A Scope after or around the Agent provided the clearest aggregate boundary.
- A valid Agent Message expression `@{div(1, 0)}` failed during input evaluation with `InvalidTemplate` before agent inference.
- The failed Agent produced no output and did not invoke the selected agent.
- An in-Scope Agent recovery changed the Scope to `Succeeded`; an outer Scope Catch was skipped.
- Without in-Scope recovery, the Agent Scope failed and its outer failure-only Catch ran.

Input-evaluation evidence does not prove how every model, knowledge, tool, human-assistance, connection, or service timeout fails. Test each reachable failure mode in the intended tenant and inspect its Activity status.

The expression editor can auto-complete partial function names into malformed text. For a complex expression:

1. Clear the entire editor and verify it is empty.
2. Use `Ask Copilot to generate an expression` when direct entry keeps introducing residue.
3. Review the suggested expression.
4. Insert it only into an empty editor.
5. Verify the exact rendered expression and `Valid` state.
6. Confirm its raw runtime input or error in Activity.

## Workflow Tools Called by Agents

An agent-tool workflow must use the native agent trigger, end with synchronous `Respond to the agent`, be published, and respond within the documented 100-second action limit.

Choose the caller contract deliberately:

| Contract | Workflow behavior | Agent-facing behavior observed |
| --- | --- | --- |
| Unhandled technical failure | Fallible Scope fails; success-only Respond is skipped | Tool card normalized the failure to service availability `5xx`; orchestrator reported HTTP 502; precise Parse JSON error remained only in Workflow Activity |
| Controlled failure result | Respond runs after Scope `Failed`/`TimedOut` and returns a bounded result | Workflow was `Succeeded`; tool card returned the controlled output; failed Parse JSON and Scope remained visible in Activity |
| Cleanup then terminal failure | Catch performs cleanup, then `End` sets `Failed` with code/message | Workflow Activity preserves the deliberate failure; propagation of the custom End code through an agent-tool caller remains unverified |

Use a controlled response when the caller needs a precise domain outcome. Prefer typed outputs such as:

- `ok`: Yes/No
- `code`: Text
- `message`: Text
- `retryable`: Yes/No
- Business result fields required by the caller

An `ok = false` controlled result is a business failure even though the workflow transport status is `Succeeded`. State that contract in the calling agent's instructions and test it explicitly.

Leave infrastructure or integrity failures unhandled when a transport failure is required. Expect the caller-visible error to be less precise than Workflow Activity.

## Calling-Agent Instructions

For an agent that invokes a workflow tool, include rules equivalent to:

```text
- Invoke this workflow only for [specific intent].
- Pass required inputs unchanged unless transformation is explicitly defined.
- Invoke once. Do not retry a failure unless the workflow marks it retryable and the operation is idempotent.
- Never claim success without the expected tool output.
- Treat ok=false as a controlled failure, not a successful business outcome.
- For an unhandled tool error, report only the visible code and message and provide a safe next step.
- Do not call a different tool as an undocumented fallback.
```

Retrying a write can duplicate external effects. Require an idempotency key or destination-specific deduplication before allowing automatic retry. No configurable retry policy or timeout duration was visible on the Function, Scope, Agent, Respond, or End nodes inspected in this tenant; do not assume classic Power Automate retry controls exist in the new experience.

## Test Matrix

Run the smallest safe matrix that covers the intended contract:

| Case | Expected evidence |
| --- | --- |
| Happy path | Try and child actions succeed; failure-only handlers are skipped |
| Unhandled child failure | Child and Scope fail; a success-only next action is skipped; overall run fails unless another handler executes |
| Outer Catch | Scope fails; Catch succeeds; overall run can succeed |
| In-Scope recovery | Child fails; recovery succeeds; Scope succeeds; outer Catch is skipped |
| Finally after Catch success | Finally succeeds |
| Finally after Catch skipped | Catch is skipped; Finally accepts `Skipped` and succeeds |
| Explicit rethrow | Catch succeeds; End action succeeds; overall run is `Failed` with configured code/message |
| Explicit cancellation | End action succeeds; overall run is `Cancelled` |
| Agent input failure | Agent fails before invocation; no output; Scope/recovery states match the selected pattern |
| Agent-tool unhandled failure | Caller sees one tool failure and no retry; Workflow Activity contains the precise internal error |
| Agent-tool controlled result | Caller receives the exact controlled output; Workflow Activity retains failed inner nodes and overall success |
| Timeout | Exercise only with a safe bounded dependency; verify `TimedOut` rather than assuming it from elapsed duration |

Before every full workflow or agent Preview invocation, apply the normal approval gate and summarize possible side effects.

## Activity Evidence

For each run, record:

- Workflow name and stable ID
- Run ID, displayed timestamp, duration, and overall status
- First failed action, exact code/message, redacted inputs, and outputs
- Scope status and diagnostic
- Recovery, Finally, Respond, and End statuses and outputs
- Every `Skipped` action and its `ActionConditionFailed` expected-versus-actual status when available
- Agent tool-call count, retries, input, card output/error, latency, and final response
- External effects or explicit confirmation that none occurred

Do not accept these shortcuts:

- Overall `Succeeded` does not mean every node succeeded.
- A Scope panel help string does not override full-run Activity behavior.
- `Branch skipped` on an edge does not prove the target action was skipped.
- A generic agent 5xx does not identify the internal workflow failure.
- Health Center validates publishability, not runtime error contracts.
- Monitor aggregation does not replace the exact Activity run.

## Verified Tenant Evidence

Historical evidence only: captured in environment `7e04bd41-a7f6-e546-b134-45656c70ef1a`. Artifact and run IDs are tenant-local and must not be reused as current-project evidence. Rerun the test matrix in the active tenant.

The following sandbox artifacts established this baseline:

| Artifact | Stable ID | Evidence |
| --- | --- | --- |
| Error Handling Semantics Lab | `93c6e541-b19f-a7ee-0ad0-c0ff6a3cc7de` | Function and Agent Scope recovery, skipped handlers, Finally, End Failed, and End Cancelled |
| Agent Tool Error Semantics Lab | `a0a4105f-a8e4-be6e-2c1a-6ca8a6b41f6f` | Unhandled 502 caller boundary and controlled synchronous failure result |
| Workflow Error Caller Lab | `b6ca8b15-7db1-4a77-b6a6-a0a4ebc956a0` | One-call/no-retry Preview traces for both workflow-tool contracts |

Representative run evidence:

- `08584174400733160064956559642CU02`: Agent input expression failed; outer Catch handled it; overall `Succeeded`.
- `08584174392324429055243882767CU09`: Agent failed; in-Scope recovery succeeded; Agent Scope succeeded; outer Catch skipped.
- `08584174378759114549234883784CU10`: outer Catch succeeded; End set overall `Failed` with `AgentScopeFailure`.
- `08584174325342388864520088628CU07`: End set overall `Cancelled`.
- `08584174350165552753619925649CU20`: unhandled agent-tool workflow failed; caller received generic 5xx/HTTP 502.
- `08584174336007537016023340379CU06`: failed Scope returned a controlled result; workflow and caller completed successfully.

## Known Gaps

- `TimedOut` is available as a Run After state, but a real node timeout was not induced in this tenant.
- No node-level retry policy or timeout-duration control was visible on the inspected nodes.
- The Agent failure test covered input evaluation before inference, not every model, tool, knowledge, connection, human-assistance, or moderation failure.
- Custom End error-code propagation through an agent-tool caller was not tested.
- Microsoft Learn for the new workflow experience does not currently document Scope or Run After semantics.

## Exit Criteria

- Every fallible block has an intentional unhandled, recovered, or rethrown contract.
- Catch and Finally nodes have verified predecessor names and Run After states.
- Scope placement matches whether recovery should clear or preserve aggregate failure.
- Agent instructions define controlled result, unhandled error, and retry behavior.
- Agent-tool workflows return synchronously within the action limit.
- Both happy and failure paths have full Activity evidence.
- Overall run status, failed inner nodes, skipped paths, caller trace, and external effects are all recorded separately.

## Current Sources

The new-experience sources document workflow construction and Activity inspection but not Scope or Run After behavior:

- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/flows-overview>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/flow-designer>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/agent-node-workflow>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/flow-agent>

Power Automate guidance describes related try/catch concepts, but use it only as conceptual background until the new Copilot Studio runtime proves the same behavior:

- <https://learn.microsoft.com/en-us/power-automate/guidance/coding-guidelines/error-handling>
