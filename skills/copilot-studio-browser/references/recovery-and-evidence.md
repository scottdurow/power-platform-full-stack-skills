# Recovery and Evidence

Use stable identity and owning pages to recover safely. Never repair by creating a duplicate without proving the original is unusable or nonauthoritative.

## Artifact Register

Maintain one row per artifact:

| Type | Name | Stable ID or URL | Environment | Owner | Connection identities | State | Last verified evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |

Allowed state vocabulary:

- Agent: `Drafted`, `Saved`, `Published`, `Connected`, `Installed`, `Submitted`, `Approved`, `Failed`
- Workflow: `Drafted`, `Saved`, `Published`, `Waiting`, `Running`, `Succeeded`, `Failed`, `Canceled`
- Validation: `Not run`, `Passed`, `Failed`, `Blocked`

Do not collapse these states into a generic `Done`.

## Evidence Hierarchy

Prefer, in order:

1. Owning artifact page with stable name or ID and terminal state
2. Reopened persisted Build surface or workflow graph
3. Preview trace, evaluation run, workflow Activity run, or Monitor session with identity
4. Verified external result in the destination system
5. Toast or transient notification only as supporting evidence

For every test record inputs in redacted form, expected result, observed result, connection identity, timestamp, terminal status, and stable conversation/run/session ID when available.

## Common Recovery Paths

### Wrong Tenant, Environment, Account, or Experience

Stop immediately. Do not save or publish. Record the visible mismatch and ask the user to select the intended target.

### Agent Save Did Not Persist

1. Reopen the agent from `Agents`.
2. Compare name, schema, language, solution, instructions, and components with the last verified record.
3. Restore only missing fields.
4. Save and reopen again.

If first-save identity differs from the contract, do not attempt to rename system identity through unsupported means. Present create-versus-accept options.

### Component Lost After OAuth

1. Return to the saved agent or workflow.
2. Verify the environment and artifact.
3. Check whether the connection exists separately from the component.
4. Reattach only the missing component.
5. Save and run a read-only connection check.

### Preview Invoked the Wrong Tool, Skill, or Agent

Use the Activity trace to compare the user request with component descriptions. Tighten overlapping descriptions or instructions, save, start `New chat`, and rerun both positive and neighboring negative cases.

### Authentication or Connection Failure

Record the nonsecret error, component, connection display identity, and affected user. Verify intended authentication mode and whether the connector is maker-bound, environment-level, service-principal-backed, or user-delegated. Do not replace it with a broader identity without approval.

### Workflow Graph Has Errors

Open `Health center`, repair one error at a time, save, and verify it disappears. Do not publish while any error remains.

### Workflow Run Failed

1. Open the exact failed run in Activity.
2. Find the first failed or unexpected node.
3. Inspect its redacted inputs, outputs, connection, duration, and error.
4. If safe, use `Load values from previous run` in that node's Test tab.
5. Repair the smallest controlling mapping or configuration.
6. Rerun the node test before requesting another full run.

If the failure is an intended runtime branch rather than a defect, follow [error handling](./error-handling.md). Record the failed child, Scope aggregate, recovery, Respond or End status, overall run status, and any calling-agent trace separately.

### Teams or Microsoft 365 Shows an Old Version

Start a new conversation or use `Start over`. Refresh the web client or sign out and back in when cache is suspected. Metadata changes can require reinstalling the agent.

For persistent Teams `SystemError` after republish, record Conversation ID, Agent ID, and time. The documented recovery order is:

1. Ask an admin to disable and re-enable the app in Teams admin center.
2. Turn the Teams channel off and on, with approval.
3. Republish, with approval.
4. Contact Microsoft Support with the recorded identifiers if unresolved.

### Approved Listing and Access Diverge

Do not lower organization access after admin approval. If catalog visibility and permissions differ, coordinate with the Teams or Microsoft 365 administrator; only an admin can remove an approved listing.

## Evidence Redaction

Never place these in screenshots or runbooks:

- Passwords, MFA codes, recovery codes, tokens, cookies, or authorization headers
- Web channel secrets or connector credentials
- Full private mail, chat, document, prompt, or tool payloads
- Personal addresses, signatures, or regulated data not required for the evidence

Use artifact IDs, conversation IDs, run IDs, timestamps, status, redacted input summaries, and controlled test identities.

## Handoff

At the end, state:

- What was created, reused, or repaired
- Exact current state of every artifact
- Which approvals were granted and consumed
- Tests run and evidence identifiers
- Tenant-specific UI or behavior drift
- Blocked or pending items and how to resume
- Cleanup actions and which require approval

The task is not complete while a requested browser operation is still running, a run is nonterminal, an approval is pending but claimed complete, or a published external result has not been verified.
