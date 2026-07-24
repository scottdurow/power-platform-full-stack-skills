# Human in the Loop for Workflows and Agents

Use this reference when a workflow or agent must request a decision, collect information, wait for a reviewer, post an Adaptive Card, or escalate automatically. The behavior below was verified in the new Copilot Studio experience. Delivery creates real Outlook or Teams messages, so use controlled tenant reviewers and apply the external-send approval gate before every test.

## Choose the Mechanism

| Need | Mechanism | Delivery | Runtime contract |
| --- | --- | --- | --- |
| Collect typed reviewer input with minimal configuration | Native `Human review` > `Request information` | Outlook or Teams in the verified tenant | Workflow waits asynchronously and exposes configured fields |
| Let an inline Agent decide that it needs help | Agent `Request human assistance` | Email to the Human review connection owner | Agent requests help automatically; callback resumption was not reliable in the verified workflow-agents channel |
| Let an agent explicitly start a Teams review | Published workflow tool containing native Human review | Teams `Workflows` bot personal chat | Caller waits synchronously; reviewer must answer before the caller deadline |
| Control exact Teams card JSON and capture rich response metadata | Microsoft Teams connector `Post adaptive card and wait for a response` | Personal chat, group chat, or supported team/channel target | Workflow waits asynchronously and returns card data, responder identity, message ID/link, and response time |
| Approval lifecycle, approval center, sequential/everyone-must-approve modes | `Standard approvals` connector | Depends on approval configuration | Separate connector contract; not the native Human review action |
| Transfer an active conversation to a service representative | Live-agent handoff / `Transfer conversation` | Configured engagement hub | Conversation-routing feature, not a paused workflow review |

Do not call every review UI an Adaptive Card. The observed Outlook request identified itself as an `Actionable Message Card`; the native Teams request and direct Teams connector request rendered as Adaptive Cards.

## Native Request Information

Add `Human review` > `Request information` after the step that supplies reviewer context.

The verified action used Microsoft Premium connector `shared_advancedapprovals`, operation `RequestForInformation`, type `OpenApiConnectionWebhook`. Configure:

- `Title`
- `Message`
- `Assigned to (first to respond)`
- `Channel`: `Outlook` or `Teams`
- One or more typed inputs

`Assigned to` accepts tenant email addresses, UPNs, or Microsoft Entra user IDs separated by semicolons. The first response wins. Use only controlled reviewers and verify each resolved tenant identity before saving.

Observed input types in the connected designer were Text with free-form, single-select, or multiselect behavior. Microsoft Learn also documents Yes/No, Email, Number, and Date. Input names without spaces avoid a documented double-brace output issue.

Each configured input becomes downstream dynamic content. In the verified two-field request:

- `Decision` was required Text with a single-select dropdown.
- `Comment` was optional free-form Text.
- Runtime output also included `responderObjectId`, although the token picker exposed only Decision and Comment during authoring.
- Responder display name, email, response time, and request status were not exposed as native Human review output tokens.

Observed node settings:

- Retry policy: `Default`
- Timeout: `PT1H`
- Async pattern: on
- Pagination: off
- Secure inputs and outputs: off by default
- Run After: predecessor `Succeeded` only by default

The one-hour node timeout is tenant evidence, not a universal reviewer SLA. Define what should happen after `TimedOut` by following [error handling](./error-handling.md).

### Outlook Delivery

In the verified Outlook run:

- Sender: `Microsoft Power Automate <flow-noreply@microsoft.com>`
- Subject: configured Human review title
- Card title: `Request information | Microsoft Copilot Studio`
- Technology surfaced by Outlook: `Actionable Message Card`
- The form rendered inline in Outlook with the configured Decision, Comment, and Submit controls.
- After Submit, controls disappeared and the message showed `Your response has been successfully submitted.` plus a submitted date.
- Workflow Activity resumed with Decision, Comment, and `responderObjectId`.

Do not ask the reviewer to reply by ordinary email. Use the inline Submit action and verify the exact workflow run resumes.

### Teams Delivery

In the verified native Teams run:

- Delivery was a personal chat with the `Workflows` app / `Workflows Bot`, not a Team channel.
- The message contained a Teams Adaptive Card.
- The card showed the configured reviewer, message, Decision, Comment, and Submit controls.
- The configured Title did not render; Teams displayed `Request information | Microsoft Copilot Studio`.
- After Submit, the same message was replaced by a confirmation Adaptive Card and no longer accepted input.
- Workflow Activity returned Decision, Comment, and `responderObjectId`.

Treat the Channel picker as tenant behavior. Microsoft Learn still stated Outlook-only at the time of verification, while the live connected schema exposed both `Outlook` and `Teams` and both passed full runs.

## Inline Agent Human Assistance

For `New agent for this workflow`, enable `Request human assistance` when the Agent should decide that it cannot proceed safely without a person.

Observed authoring behavior:

- Enabling the toggle attached a disabled backing tool named `Advanced Approvals - Request for information`.
- It required a separate `Human review` connection.
- The request was emailed to the connection owner.
- No recipient, channel, confidence threshold, response schema, timeout, reminder, reassignment, or fallback control was exposed.
- Reviewer fields were determined by the Agent's generated request, not by a designer-defined schema.

Instructions should define an explicit escalation contract:

```text
- Human confirmation is mandatory for [bounded conditions].
- Request human assistance before deciding.
- Ask for [allowed decisions] and a rationale.
- Do not infer or fabricate a human reply.
- Do not retry or send to another destination.
- After a real reply, summarize the original case, decision, and rationale.
```

Do not assume a prompt can force callback resumption. In the verified run:

1. The inline Agent automatically called `Request information` and delivered an Outlook Actionable Message Card.
2. The workflow-agents channel reported that the asynchronous webhook callback could not be resumed because it was not host-managed.
3. The Agent returned a successful text response explaining that human confirmation could not be completed; it made no decision.
4. The reviewer later submitted the card successfully, but the already-terminal workflow run did not resume or change.

This proves automatic request delivery, not successful workflow continuation. Keep the toggle experimental until the intended channel proves request, wait, callback, resumed Agent output, and downstream execution in one correlated run.

## Agent-Triggered Review Workflow

For deterministic agent-driven escalation, create a workflow tool:

```text
When an agent calls the flow
  -> Human review: Request information
  -> Respond to the agent
```

Requirements:

- Native agent trigger with typed case inputs
- Human review assigned to an explicit reviewer and channel
- Synchronous `Respond to the agent` with Asynchronous response off
- Typed decision, rationale, and summary outputs
- Published workflow added as the calling agent's only escalation tool when isolation matters
- Calling-agent instructions requiring one call, no retry, no independent decision, and exact output reporting

Run a neighboring no-call Preview case before the positive request.

### Synchronous Deadline

Human review can outlive the agent caller's synchronous wait.

Observed cases in the same tenant:

- Slow response: the tool card waited `120.0s`, returned generic service-availability 5xx / HTTP 504, and the agent correctly did not retry. The reviewer answered after 3m 6s; Human review succeeded, but `Respond to the agent` failed because the client connection had already closed.
- Fast response: the reviewer submitted the Teams card quickly enough for a 79.9-second tool result. Human review and Respond succeeded, and the caller received exact decision, rationale, and summary outputs.

Microsoft Learn documents a 100-second workflow-action limit, while the verified Preview trace displayed a 120-second caller latency before 504. Design to the shorter documented bound and leave operational margin; do not treat either value as a human-review SLA.

Use an agent-called synchronous review only when the reviewer is expected to be present and respond immediately. For ordinary human latency, start an asynchronous workflow independently and notify the user that the review is pending rather than holding an agent tool call open.

The same caller deadline applies when the workflow waits on a direct Teams connector card instead of native Human review. A historical `Post adaptive card and wait for a response` workflow returned successfully to its calling agent in 64.1 seconds with one call, no retry, correlation ID, decision, rationale, message ID/link, responder identity, and response time. This improved correlation and output richness; it did not create durable re-entry after the original agent turn ended.

## Direct Teams Adaptive Card Connector

Use Microsoft Teams connector `Post adaptive card and wait for a response` when native Human review does not expose enough card or response control.

Observed configuration:

- Connector operation: `PostCardAndWaitForResponse`
- Type: `OpenApiConnectionWebhook`
- `Post as`: `Flow bot`
- `Post in`: `Chat with Flow bot` for a personal chat
- Recipient: resolved tenant user
- `Message`: Adaptive Card JSON
- Optional `Update message`

The verified card used schema version 1.4 with `Input.ChoiceSet`, `Input.Text`, and `Action.Submit`. After submission, Teams replaced the card with the configured update message and `Your response was sent to the app`.

Unlike native Human review, the connector exposed rich response tokens:

- `responseTime`
- `submitActionId`
- `messageId`
- `messageLink`
- Responder object, object ID, tenant ID, email, UPN, and display name
- Raw card `data` plus named submitted fields
- Channel, team, and channel metadata when applicable

In a personal chat, team/channel/invoke fields were empty. Do not require them unless the chosen target actually supplies them.

Observed settings matched native Human review: retry `Default`, timeout `PT1H`, async pattern on, pagination off, and predecessor `Succeeded` Run After. A Teams connection was separate from the Human review connection.

Do not assume a configured timeout reaches the runtime. In a bounded timeout probe, the native Human review designer and published graph preserved `PT10S`, but the compiled `OpenApiConnectionWebhook` action omitted executable timeout configuration. The request was still `Waiting` after 1h 16m with Teams message `1784242567435` active; it accepted a response after 1h 21m, completed `Succeeded`, skipped its `TimedOut` handler, and ran Finally. Inspect the compiled action and prove the real `TimedOut` path before relying on it.

Custom cards introduce additional responsibilities:

- Validate the Adaptive Card JSON and supported version.
- Keep payload size within Teams connector limits.
- Use an action that waits for a response when response data is required.
- Verify personal chat versus group chat or channel semantics.
- Capture the message ID/link and responder identity when the declared evidence contract requires reviewer attribution or end-to-end request correlation.
- Do not include secrets or sensitive data in the card or Activity evidence.

## Native Review Versus Direct Connector

| Capability | Native Human review | Teams connector wait action |
| --- | --- | --- |
| Card authoring | Generated by platform | Full Adaptive Card JSON |
| Outlook | Yes | No; use an Outlook connector action separately |
| Teams personal chat | Yes in verified tenant | Yes |
| Reviewer inputs | Designer-defined typed fields | Card input IDs |
| Responder metadata | `responderObjectId` observed | Rich identity, response time, message ID/link |
| Update message | Platform confirmation | Configurable |
| Connection | Human review / Advanced Approvals | Microsoft Teams |
| Best use | Standard request form | Custom layout, metadata, or Teams-specific interaction |

Use native Human review unless the custom card or richer response metadata is a real requirement.

## Approvals and Live-Agent Handoff

Do not conflate adjacent capabilities:

- `Standard approvals` is a separate connector with create, start-and-wait, and wait operations. Use it for approval lifecycle and approval-center semantics.
- Outlook connector actions such as approval email or email with options are separate from native Human review.
- Teams connector Adaptive Cards are separate from native Human review even though both can render in the Workflows bot chat.
- Live-agent handoff transfers a conversation through an engagement hub; it does not pause a workflow for typed reviewer input.

Inspect the active picker and connection before choosing a mechanism.

An Add search for `approval` settled at 66 results. Native `Human review` and `Standard approvals` appeared first; Standard approvals exposed `Create an approval`, `Wait for an approval`, `Start and wait for an approval`, and `Start and wait for an approval of text`. Office 365 Outlook was Featured before search but did not appear in those approval results. Search ordering is tenant evidence, not proof that Outlook approval/options actions are absent from their own provider.

## Proactive Messaging and Conversation Re-entry

Separate outbound message identity from durable conversational resumption.

The verified Microsoft Teams connector exposed `Post as` values:

- `Microsoft Copilot Studio agent`
- `Flow bot`
- `Enter custom value`

This means a workflow can post through a published Copilot Studio agent identity when Teams prerequisites, installation/access, environment, and personal-chat requirements are satisfied. It is still a Teams connector action in a workflow, not an autonomous agent setting. The historical review labs used `Flow bot`; agent-identity posting was catalog-inspected but not sent.

No first-class `proactive`, `autonomous`, `resume conversation`, or agent scheduler control appeared in the new agent Build or Settings surfaces. Relevant alternatives were connectors:

- Teams message, card, feed-notification, and chat actions
- Outlook send and email-with-options actions
- Third-party proactive-message actions
- Workflow `Recurrence`, Connector, and HTTP triggers

Global Copilot Studio `Chat history` allowed a maker to manually `Resume conversation`, but stated that past conversations are retained for 22 hours. This is bounded authoring-chat history, not durable runtime callback into an end-user agent conversation. Agent Ops exposed evaluation inventory and monitor entry points, not pending human tasks or conversation resumption.

`Respond to the agent` with `Asynchronous response` on returns `202 Accepted` and a `Location` header for later state retrieval. Current agent-tool requirements require this switch off, so async-on workflows are not eligible for normal agent-tool invocation. Polling a Location URL is a client integration pattern, not a verified way to reopen the original agent turn.

Therefore:

- Use workflow/connector messaging when proactive notification is sufficient.
- Use a synchronous workflow tool only when the human can answer within the caller window.
- For long human latency, persist correlation and business state outside the conversation, send a notification, and let the user initiate or resume a later turn that looks up that state.
- Do not claim that a late workflow callback will re-enter the original conversation unless the target channel proves it end to end.

## Failure and Timeout Design

Every waiting action needs a bounded failure contract:

1. Put the review action in a Scope when aggregate status matters.
2. Configure a timeout path using `Run After` > `TimedOut`.
3. Decide whether timeout means controlled pending result, cancellation, reassignment, or terminal failure.
4. Do not retry a send blindly; retries can create duplicate reviewer cards.
5. Record message/request correlation data before waiting.
6. If a late response can arrive after caller timeout, verify whether it is ignored, completes only the workflow, or resumes the original caller.
7. Compare the persisted designer timeout with compiled/runtime action metadata; a visible ISO-8601 value is not sufficient evidence that the webhook enforces it.

Follow [error handling](./error-handling.md) for Scope, Catch, Finally, and End behavior.

## Test Matrix

For each intended delivery mechanism, test:

| Case | Required evidence |
| --- | --- |
| No-call agent case | No workflow/tool card and no external message |
| Delivery | Exact reviewer, destination, sender/app, message/card identity, and timestamp |
| Waiting | Human review or connector node is `Waiting`; downstream action has not run |
| Valid response | Submitted values return as exact typed outputs and downstream mappings |
| Post-submit state | Card is replaced or disabled and cannot be submitted again |
| First-response behavior | One response completes the request; do not send a second response merely to test rejection |
| Timeout | Compiled action enforces the configured value and `TimedOut` path executes without duplicate send; induce only with a bounded safe test |
| Agent automatic assistance | Request is sent, callback resumes, Agent incorporates real reply, and downstream node runs |
| Agent-called review | A timestamped response inside the declared caller budget returns the expected typed output; a response beyond the caller deadline returns the declared timeout/error with zero retry |
| Unauthorized neighboring prompt | Agent does not invoke the review workflow |

Every positive case is an external effect. State recipient, channel, payload summary, expected card, and verification method immediately before execution.

## Evidence Checklist

Record:

- Artifact and stable ID
- Connection type, ID, and nonsecret display identity when visible
- Reviewer UPN/object ID and delivery channel
- Exact synthetic title/message and input schema
- Workflow run ID, start/end, duration, and overall status
- Waiting action status, timeout/retry/async settings, outputs, and errors
- Outlook subject/sender/card title or Teams app/chat/message ID/link
- Submitted values, responder metadata, response time, and post-submit state
- Agent tool-call count, retries, latency, card output/error, and final response
- Correlation IDs when exposed
- Monitor propagation state
- Confirmation that no unintended messages or business actions occurred

## Verified Tenant Evidence

Historical evidence only: captured in environment `7e04bd41-a7f6-e546-b134-45656c70ef1a`. Artifact, message, conversation, and run IDs are tenant-local and must not be reused as current-project evidence. Rerun the delivery and callback matrix in the active tenant.

| Artifact | Stable ID | Verified behavior |
| --- | --- | --- |
| Human Review Channel Lab | `112f04bb-e438-3073-a83f-8d1493c0d055` | Native Outlook Actionable Message and Teams Adaptive Card delivery, first response, downstream Decision/Comment |
| Inline Agent Human Assistance Lab | `55ac3390-b610-5266-0f60-b1371377fd06` | Automatic Outlook request delivery; workflow-agents callback could not resume |
| Agent HITL Teams Tool Lab | `f2e0c729-c60c-7d0b-a734-2f7570676585` | Slow caller 504 and fast 79.9-second synchronous Teams review success |
| HITL Workflow Caller Lab | `31345dd9-8d7d-4c5b-9b34-35f1d6d922b9` | No-call routing plus one-call/no-retry caller traces |
| Teams Adaptive Card Connector Lab | `31b1e7a9-45e7-8bbf-591e-907359fb8224` | Custom Adaptive Card 1.4 and rich Teams response metadata |
| Agent Teams Card Conversation Lab | `390fc1b2-08e9-b493-c72a-b1575259590d` | Agent-called custom Teams card returned correlated output in 64.1 seconds |
| Review Conversation Agent | `13cfe395-88f2-43d0-8eea-dd897314658b` | One-call/no-retry correlated Teams review caller |
| Human Review Timeout Lab | `205a5a64-ee13-bf74-217e-d71461813bef` | `PT10S` persisted but was not compiled; active response accepted after 1h 21m |

Representative runs:

- `08584174227348919719303927629cU14`: native Outlook review succeeded in 6m 30s.
- `08584174209624232922087652342CU16`: native Teams review succeeded in 4m 32s.
- `08584174194233574412014718188CU21`: inline Agent sent assistance request but callback did not resume.
- `08584173850602197817308399124CU10`: slow agent-called Teams review ended HTTP 504 after caller timeout.
- `08584173843461854120434025278CU09`: fast agent-called Teams review succeeded in 79.845s.
- `08584173810790139070444347836CU15`: direct Teams connector card succeeded in 2m 2s.
- `08584173668367044513275173274CU25`: agent-called direct Teams connector card returned correlation `CASE-C-101` in 64.1 seconds.
- `08584173643214819617475356274CU15`: configured `PT10S` did not execute; native review accepted a response after 1h 21m.

## Known Gaps

- Native Human review Teams delivery is live tenant evidence but remained behind Microsoft Learn's Outlook-only text at verification time.
- Native Human review did not expose reviewer email/display name, response time, request ID, reminder, reassignment, or expiration controls.
- Inline Agent assistance did not expose recipient, channel, threshold, response schema, or timeout controls, and its callback did not resume in the tested workflow-agents channel.
- No real native Human review or Teams connector `TimedOut` state was induced. A `PT10S` native-review probe demonstrated that the designer value could be omitted from the compiled webhook action.
- Standard approvals and Outlook connector approval/options actions were cataloged but not run.
- Team/channel Adaptive Card delivery was not run; verified Teams deliveries used personal Workflows bot chat.
- Live-agent conversation handoff was documented but not configured or tested.
- Durable asynchronous re-entry into an agent conversation after its original turn ended was not demonstrated. Verified agent-called reviews were synchronous completions inside the caller window.
- Teams `Post as Microsoft Copilot Studio agent` was visible but not runtime-tested. Global Chat's 22-hour manual resume is authoring history, not end-user proactive conversation continuation.

## Current Sources

- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/flows-request-for-information>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/agent-node-workflow>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/flow-agent>
- <https://learn.microsoft.com/en-us/connectors/teams/#post-adaptive-card-and-wait-for-a-response>
- <https://learn.microsoft.com/en-us/connectors/approvals/>
- <https://learn.microsoft.com/en-us/connectors/office365/>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/advanced-hand-off>
