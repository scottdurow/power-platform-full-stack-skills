# Agent Validation

Use Preview for interactive debugging, Evaluate for repeatable test sets, and Monitor for published runtime activity. Tests can invoke real tools and connections.

## Build a Test Contract

Define synthetic cases before running them:

- Happy path
- Ambiguous input
- Out-of-scope or refusal path
- Missing authorization or missing data
- Correct knowledge source and citation
- Tool-selection case
- Neighboring case where the tool or skill must not run
- Controlled workflow-tool failure with an expected typed result
- Unhandled workflow-tool failure with no retry and an expected caller-visible error
- Human-review no-call, delivery, waiting, response, timeout, and post-submit cases
- Inline-Agent assistance request plus callback resumption
- Agent-called review with one timestamped response inside the declared caller budget and one timestamped response beyond the caller deadline
- Connected-agent delegation and nondelegation
- Memory capture, application, and isolation when enabled
- Prompt-injection text embedded in a document, email, chat, website, or tool result
- File type, exact byte-size boundary, marker/digest, transformation, output attachment/link, and cleanup
- Channel-specific formatting and authentication

For each case record expected response properties, expected knowledge/tool/skill/agent calls, forbidden calls, external effects, and pass criteria.

When the result will support a quality, performance, routing, or readiness claim, define the dataset version, sample size, repetitions, model, profile, channels, thresholds, and hard assertions using [quantitative validation](./quantitative-validation.md).

## Preview

Open the saved agent and select `Preview`.

- Maker view shows reasoning/activity information.
- Turn on `End user preview` to inspect the user-facing response without debugging information.
- Use `New chat` between independent cases to remove prior conversation context.
- Every displayed prompt suggestion must be a complete in-scope request whose default path has no unapproved external effect. Execute each suggestion in a new chat and verify its declared response, route, forbidden calls, and external-effect assertions.

Before sending a prompt, determine whether orchestration could invoke a write-capable tool. Obtain approval when it can.

### Activity Trace

With `End user preview` off, inspect the trace. Documented nodes include:

- User message and Agent response
- Knowledge and citations
- Ran action
- Tool, Connector, Flow, and Skill
- Error
- Complete

Expand relevant nodes and verify inputs, outputs, duration, source attribution, and errors. Selecting a source or tool can return to its Build component for repair.

The verified tenant rendered a short reasoning summary inline with each agent turn rather than in a separate trace pane. Tool calls appeared as expandable cards containing `Input`, `Output`, and latency. Use whichever trace representation is visible and do not claim a separate activity panel exists when it does not.

`End user preview` is also a trace-boundary check. In the verified tenant, maker mode exposed orchestration rationale, skill loading, bundle lookup, and sandbox diagnostics; end-user mode retained the final answer and attachments but hid those diagnostic elements.

The same author Preview exposed built-in read, glob, write, and `bash` capabilities even though the agent Tools panel was empty. A real Python 3.12.9 process and downloadable file output were possible, while outbound HTTPS was blocked. In that verified sandbox, `/app` was read-only and `/tmp` supported write, read, and delete operations. Treat this as historical sandbox evidence, not as an attached tool or a promise about another tenant or published channel.

For packaged skills, distinguish these checkpoints:

1. ZIP accepted in the editor.
2. Full file tree visible and downloadable in the editor.
3. Skill wrapper loaded in Preview.
4. Bundle reference resolves in the runtime filesystem.
5. Packaged instructions and resources are readable.
6. Packaged script executes and returns observable output.
7. After publication, the same declared input, output, file, routing, safety, and no-write assertions pass in each target channel.

Do not collapse a successful earlier checkpoint into evidence for a later one.

For any file case, also distinguish upload acceptance, model/tool access, parsed content, transformation, attachment rendering, successful download, file open, and digest equality. Follow [file handling](./file-handling.md); a filename in a response isn't proof that bytes were returned.

The verified custom ZIP failed at checkpoint 4 in draft Preview but passed checkpoints 4 through 6 immediately after agent publication. The published run produced a downloadable report with an independently verified signature. This is tenant evidence that publication can be the deployment boundary for package bundles, not permission to assume every package will deploy successfully.

For connected agents, expand the call card and record the delegated task, returned response, specialist conversation ID, latency, citations, and whether the primary agent preserved source links. Then run a neighboring case and verify there is no connected-agent card.

Response text meeting its content assertions is not sufficient evidence when the trace shows the wrong source, tool, connection, or connected agent.

For workflow tools, correlate the agent trace with the exact Workflow Activity run. Record call count, retries, input, card output or error, latency, final response, overall workflow status, failed inner nodes, Scope status, and Respond or End status. An unhandled workflow failure can surface to the agent only as a generic 5xx, while the precise error remains in Activity. Follow [error handling](./error-handling.md).

For HITL, also correlate the external Outlook or Teams card. Record reviewer/destination, sender or app, message/card identity, waiting state, submitted values, responder metadata, response time, post-submit state, workflow resumption, and caller deadline. A delivered card is not proof that an inline Agent callback resumed. Follow [human in the loop](./human-in-the-loop.md).

### Preview History

Select `History`. Records can show:

- Date and description
- Status: `Completed`, `In progress`, `Failed`, `Auth required`, or `Input required`
- Channel and processed agent version
- Steps/turns, last step, and duration

Use `Find by ID` or status filters to reopen the exact conversation. `New chat` saves the current conversation to history automatically.

History is capability-dependent. The verified tenant exposed `New chat` and `End user preview` but no `History` control. When History is absent, preserve only redacted evidence available in the current chat and do not claim that the conversation can be reopened later.

Record conversation IDs when they help reproduce a failure, but do not copy sensitive transcripts into the runbook.

## Evaluate

For the full create/run/review/improve workflow, the user-profile connection gate, scoring limits, and a live-verification plan, use [evaluations](./evaluations.md). The essentials:

Use `Evaluate` for repeatable, many-case validation and comparisons across changes.

1. Select `New evaluation`.
2. Add conversations by one of these methods:
   - Upload a CSV, maximum 5 MB
   - `Quick conversation set` to generate 10 cases
   - Write cases manually
   - After an initial run, add generated sets of 10, 25, or 50 when visible
3. Review every generated or imported case. Do not send sensitive production conversations to an evaluation casually.
4. Configure a name, test method, agent version, and authenticated user profile.
5. Select `Save` to persist without running or `Evaluate` to run.

The current new-experience test method is `General quality`. It assesses properties such as relevance and completeness and does not compare the response with an expected answer. Keep deterministic acceptance checks outside that score.

A setup probe measured the current builder before the run gate:

- Data source options: CSV (maximum 5 MB), Quick conversation set (10 conversations), or manual conversations.
- Test method: `General quality`, the only visible option.
- Optional expected-answer field: `Reference`; General quality still does not compare against it deterministically.
- Maximum observed conversation editor length: 6 question/answer pairs.
- Agent version was not visible on the pre-run setup surface.
- An authenticated evaluation profile was required for an Agent using tools.
- The signed-in tenant account was listed as `Create Connection`; there were 0 ready profiles.

The bounded evaluation was stopped with 0 saves, 0 runs, and 0 retries rather than creating a new credential binding implicitly. Treat evaluation profile creation as a connection authorization gate. Maker Preview plus correlated Workflow Activity remains the deterministic route when tool-call cardinality, exact inputs, and exact outputs must be asserted.

An evaluation runs under the selected user profile and can exercise tools and connections. Treat it as side-effecting unless every reachable operation is read-only or safely mocked.

Each run is saved separately. After a bounded change, rerun the same test set and compare rather than replacing prior evidence.

## Sharing for View and Test

The new experience supports sharing with individual users, security groups, or the organization for viewing, testing, and use. It does not grant coauthor editing rights.

Prerequisites include `Authenticate with Microsoft`. Viewers need the applicable Copilot Studio license. Connections tied to individual identities can behave differently for viewers.

The `Share` action can prompt for publication. Publication and sharing are separate approval gates. Do not publish merely to continue a share dialog without approval.

For private validation:

1. Share with controlled viewers only.
2. Verify the access list and end-user access setting.
3. Have the controlled viewer run the same test contract.
4. Verify connection/authentication behavior under that user's identity.

## Monitor

`Monitor` is unavailable until the agent is published.

Use it to inspect:

- Analytics: conversation volume, engagement, satisfaction, response quality, and tool use
- Sessions: status, duration, messages, tools, transcript, and knowledge usage
- Recent tasks: status, description, last updated, and originating location
- Files: accessed files filtered by types such as Word, Excel, PowerPoint, and Notes
- Failed or rejected sessions and authentication/tool errors

Monitor layouts vary. The verified tenant opened an analytics dashboard with time range, AI summary, conversation sessions, engagement, reactions, average daily active users, savings, and tool use. It did not expose Recent tasks or Files in the visible surface, and session download was disabled by permission. Record the controls actually available to the signed-in account.

Published channel traffic can be delayed in Monitor. During verification, successful Microsoft 365 and Teams conversations still showed zero conversation sessions immediately afterward. Record the client conversation IDs and terminal responses first, and describe Monitor as pending propagation rather than treating zero as a failed channel run.

Author Preview turns can also remain absent from Monitor after publication. In the verified tenant, published skill and connected-agent Preview tests left conversation sessions, engagement, reactions, and tool use at zero. Preserve Preview traces and downloadable outputs as terminal evidence for those tests.

Monitor is delayed operational evidence, not a substitute for repeatable prepublication evaluation. Measure propagation with timestamped cases and report p50/p95/max delay before assigning an operational SLO or using a phrase such as near-real-time.

## Exit Criteria

- Every test case has a recorded result and trace or evaluation evidence.
- Correct sources, tools, skills, connections, and connected agents were used.
- Forbidden calls and unintended writes did not occur.
- Authentication and user-bound data were tested under controlled identities.
- Evaluation comparisons are retained when requested.
- Published runtime checks appear in Monitor when release is in scope.
- Failures have conversation, session, or trace identity sufficient for safe reproduction.

## Current Sources

- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/preview-overview>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/authoring-activity-trace>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/preview-history>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/analytics-agent-evaluation-intro>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/analytics-agent-evaluation-create>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/analytics-overview>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/authoring-share-agent>
