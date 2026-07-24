# Workflows in the New Experience

The new workflow experience is a public preview. It uses a redesigned visual canvas with deterministic workflow logic, native AI actions, agent handoffs, human review, node-level testing, and live run activity.

## Create or Open a Workflow

1. Select `Workflows`.
2. Search for an exact or near-match artifact before creating.
3. Select `New workflow` only when the artifact contract requires creation.
4. Configure the trigger on the initial Start node.
5. For an existing workflow, open it and select `Build`.

A workflow requires one trigger and at least one action. In the verified Start picker, the exact top-level families were `Manual`, `Recurrence`, `Connector`, `When a HTTP request is received`, and `When an agent calls the workflow`. `Connector` opened a product catalog; polling, event, and webhook were not separate visible top-level families. Treat this as dated tenant evidence and inspect the active picker.

On the preview host, the new shell exposes first-class `Agents` and `Workflows` navigation plus a checked `New experience` switch. The verified new workflow designer used `/flows/new/canvas`, a manual Start node, and a palette containing Agent, Classify, M365 Copilot, Human review, Connector, Function, Variable, If/Else, Loop, and Note.

In the historical verified sandbox:

- Adding Classify after Start connected it automatically and created `Category 1`, `Category 2`, and `Other` branches.
- Classify exposed `Configure` and `Run node` tabs but required an Agent connection before input, model, category, and example fields appeared.
- Agent exposed `Configure`, `Run node`, and `Evaluate`; its Evaluate tab required a prior node test response.
- M365 Copilot defaulted to `Chat Copilot` and required an M365 Copilot connection before message and advanced fields appeared.
- Human review defaulted to `Request information` and required its own connection before recipient and input fields appeared.
- With no existing connections, each connection picker offered `Create new connection`; opening that action is an authorization gate.
- Full workflow Test remained disabled until publication. Do not use publication merely to unlock testing without approval.

Natural-language workflow generation through `/build` can take several minutes while it searches action schemas. One verified build took 5 minutes 50 seconds and produced a correct new-experience graph with a manual trigger, Classify, inline Agent, and deterministic fallback nodes. The generator stated that this surface could not assign the workflow to a requested Power Platform solution; verify solution placement separately instead of trusting the request was applied.

Initial connection and mapping state can change after reopen:

- Initial Health Center showed missing connections for Classify and inline Agent.
- Reopening by stable workflow ID automatically selected an existing Classify connection without new consent.
- `Input to classify` remained blank even though Health Center stopped reporting that node.
- The manual trigger retained its required schema fields only as disabled previous configuration because its connector connection failed.
- The inline Agent still had no available connection and offered only `Create new connection`.

The verified repair was:

1. Create the Microsoft Preview `Agents` connection for the inline Agent after explicit approval. Its connection dialog described the action as `Run an agent as part of a Workflow`; the existing signed-in account completed OAuth without a password prompt.
2. Replace the unrecoverable connector-backed trigger with native `Manual`. Searching `manual` showed two identically named `Manually trigger a flow` choices: one under `Request` and one under `Manually trigger a flow`. The latter produced type `Manual`, description `Run this workflow on demand`, and no connection requirement.
3. Recreate the trigger schema because replacement did not migrate it. Required Text inputs `Request` and `Audience` and required Yes/No input `IncludeDetails` received internal keys `text`, `text_1`, and `boolean`.
4. Remove old friendly-name expressions and insert native dynamic-content tokens from Start. The accepted Classify mapping used only `Request`; the inline Agent used `Request`, `Audience`, and `IncludeDetails`.
5. Save, reload, reopen every affected node, and verify connection, model, native tokens, instructions, and output schema before publication.

Health Center can under-report semantic defects. Token mode can look blank while expression mode retains a stale friendly-name expression such as `@triggerBody()?['Request']`. Monaco autocomplete can append malformed residue while still reporting `Valid`. If a token field behaves inconsistently, remove its token, clear the entire field until it has no text or children, and reinsert the native dynamic-content token. Verify the raw node input in a full Activity run; do not accept the editor's validation badge alone.

After natural-language workflow authoring or any reopen, inspect every node even when Health Center is clean. An auto-selected connection can hide a required mapping that is stale or blank.

Do not infer the new workflow experience from a `v3=true` URL on the production host. During verification, `copilotstudio.microsoft.com` opened `/flows/new?...&v3=true` but generated an `Agent flows` canvas with `When Power Apps calls a flow (V2)`, `Initialise variable`, and `Switch`, despite a request for a manual trigger and AI Classify node. Flow checker reported zero errors because semantic mismatch is not a platform validation error.

Use this discriminator before saving:

- New workflow experience: the owning surface and Add pane expose the requested new nodes such as Agent, M365 Copilot, Classify, and human review.
- Classic agent flow: the surface says `Agent flows` and uses Power Automate connector cards and controls such as `Switch`.

If the request requires the new experience but the generated graph is classic, stop, continue without saving, and record the capability as unavailable. Do not preserve a syntactically valid but semantically wrong flow.

## Designer Discipline

1. Define trigger inputs and types first.
2. Select `Add a step` after the intended card.
3. Add one action or control at a time.
4. Select the card and configure parameters in the right panel.
5. Use the dynamic-content picker for upstream values and verify source step and type.
6. Save and verify each logical section.
7. Use zoom, fit view, tidy up, and vertical layout to inspect the complete graph.

The Add pane can expose AI capabilities, human-in-the-loop actions, built-in controls and data operations, connectors, and child workflows. Use the visible picker as source of truth.

### Current Add Catalog Evidence

A settled catalog probe in the new designer found:

| Query | Settled result count | Direct native result |
| --- | ---: | --- |
| `Prompt` | 49 | Banner: `Prompt is now called Agent`; use the first-class `Agent` action |
| `AI Prompt` | 938 | No first-class AI Prompt; connector operations only |
| `Time` | 680 | Built-in Function family; `Convert time zone`, `Add to time`, `Subtract from time`, `Current time`, plus Schedule `Delay until` |
| `Date Time` | 963 | Four built-in Date Time operations above |
| `Switch` | 12 | Enabled first-class `Switch`: `Branch based on the value of an expression.` |
| `Power Fx` | 921 | No direct provider/action label; expression fields are a separate authoring surface |
| `parallel branch` | 27 | No direct workflow parallel-branch action |
| `child workflow` | 251 | Connector operation `Flows` > `Run a Child Flow`; no first-class native child-workflow action |
| `Computer Use` / `Computer-Using Agent` | 970 / 972 | No direct result |
| `Code Execution` | 744 | Connector operations only; no first-class native node |
| `Document Extract` | 971 | 18 connector extraction actions; no first-class native node |

Multiword search is fuzzy/token-OR, so raw result count is not exact-feature count. Repeat settled polls and inspect direct labels rather than inferring availability from count. Computer Use, native workflow Code Execution, and native Document Extract were absent as first-class nodes in this tenant; treat any capability described as planned or upcoming as unavailable until it appears as a first-class node in the active designer.

Rename Connector and Function workflow nodes from the node-panel header control labeled `Click to rename`. Node `Code view` is read-only in the verified designer; use it for inspection and copying, not as a supported graph-editing surface.

## Specialized AI Nodes

### Agent Node

The Agent node supports:

- `An existing agent`: select a published agent and supply a per-run `Message`.
- `New agent for this workflow`: create an inline agent scoped to this workflow. Its `Instructions` also serve as the per-run prompt.

An inline agent can configure:

- Model
- Work IQ
- MCP servers and connector tools
- Public website and SharePoint knowledge
- `Text response`, `Structured output`, or JSON-schema `Custom structured output`
- `Request human assistance when unsure`

Do not infer that every agent-level knowledge source is available to an inline workflow agent. The current inline-agent documentation lists public websites and SharePoint; use an explicit workflow or MCP step for other data unless the active picker proves support.

Structured fields become downstream dynamic-content tokens. Prefer a strict schema for branching, record writes, or APIs.

The documented new-experience Agent output shapes are text, structured object, and custom JSON object. A binary file output isn't documented. Use [file handling](./file-handling.md) for small typed file inputs, document-output bytes in compatible flow surfaces, durable file IDs/URLs, and large-file transfer patterns. Do not put base64 file data into an Agent instruction or structured response.

The human-assistance toggle emails the connection owner and pauses for a response. Use it only with a controlled owner mailbox and explicit escalation criteria.

### Microsoft 365 Copilot Node

The `M365 Copilot` node runs as the user in its `Connection` field and can ground on everything that identity can access in mail, files, calendar, and chats.

Configure:

- Connection identity
- `Message` with dynamic content and required output form
- Optional `Advanced parameters` > `Agent`
- Time zone for relative date interpretation

The Agent picker can include Microsoft 365 Copilot, Researcher, Analyst, and tenant Agent Builder agents. Leave Agent empty for general Microsoft 365 Copilot.

Treat this as a high-privilege read and generation boundary. Record the connection identity and use synthetic or authorized source data.

Disconnected-state drift: accessibility exposed current action `Chat Copilot`, while the visual action selector rendered blank and opened `No actions available`. `Message` and `Advanced parameters` > `Agent` remained hidden until a new M365 Copilot connection was created. Do not claim those fields or picker contents from a disconnected node.

### Classify Node

Configure:

- `Input to classify`: free-form text, optionally combined from multiple upstream values
- Model
- Distinct category names
- `Describe what belongs in this category`
- Optional examples mapped to categories

Each category becomes a branch. The automatic `Default` category appears as `Other`. Always wire `Other` to a fallback such as manual review, logging, or notification.

Use Classify only for semantic routing into a known set. Use an Agent node when the step must also reason, call tools, use knowledge, or return structured fields.

### Request for Information

Add `Human review` > `Request for information` to pause a workflow and collect reviewer input.

Required fields:

- Title
- Message
- Assigned to

Current behavior and constraints:

- The verified connected schema exposed `Outlook` and `Teams`; both passed published full runs. Microsoft Learn still described Outlook-only at the time, so verify the live Channel picker.
- Outlook rendered an inline Actionable Message Card sent by Microsoft Power Automate.
- Teams delivered a personal `Workflows` bot Adaptive Card rather than a Team/channel post.
- Assignees must be in the tenant.
- The first response is used; later responses are ignored.
- Input types are Text, Yes/No, Email, Number, and Date.
- Text inputs can offer single-select or multiselect choices.
- Input names without spaces avoid a known double-brace output issue.
- The verified node used retry `Default`, timeout `PT1H`, and async pattern on.

Every input becomes downstream dynamic content. Sending the request is an external effect and requires approval with exact recipients and payload summary.

For mechanism selection, inline-Agent assistance, synchronous caller deadlines, custom Teams Adaptive Cards, delivery evidence, and timeout design, follow [human in the loop](./human-in-the-loop.md).

## Errors and Publication

Errors appear in red. Open the `Health center` banner to list all errors. A workflow cannot publish until every error is fixed.

Health Center covers design-time publishability, not the runtime error contract. For Scope, `Run After`, try/catch/finally, in-Scope recovery, End status, Agent failures, and workflow-tool caller behavior, follow [error handling](./error-handling.md).

The draft workflow Monitor view can be available before publication. With no runs, it showed unavailable overview totals, zero chart activity, and no actions data. Monitor availability does not imply the graph is publishable or runnable.

Publishing is a user-controlled gate. After approval, select `Publish` and verify the owning page shows the exact workflow and `Published` state. In the verified tenant, terminal publication enabled Test and changed Publish to `No changes to publish`.

Monitor analytics can lag behind Activity. After three successful Activity runs, `Last 7 days` still showed `—` for run and action aggregates, `Total errors: 0`, and no actions data. Record that as propagation lag; never reinterpret unavailable Monitor totals as zero runs.

## Testing

### Test a Single Node

Open the node's `Test` tab or play control. Supply mock values or load upstream outputs from one of the 10 most recent runs. Inputs show expected types.

`Run test` executes the node in isolation against the real connector or service API. It does not run the rest of the workflow and does not publish, but it can still read, send, create, update, or delete external data. Gate side effects.

Treat visible mock values as proposed inputs until raw test details prove they propagated. In one verified inline Agent test, the UI showed nonblank upstream mocks while the executed model message contained blank values and omitted a required output field. Use isolated tests for diagnosis, then require a full approved run before accepting cross-node token propagation or schema enforcement.

### Test the Full Workflow

The top command-bar `Test` runs the graph against the live runtime. Before starting, it can:

- Save and publish unsaved or first-time changes
- Install new connections
- Trigger the workflow

Always obtain explicit approval immediately before a full test.

Trigger behavior:

- Manual or HTTP: enter typed trigger inputs and run immediately.
- Scheduled or polling: starts or runs once depending on installation state.
- Connector event: publishes and displays `Waiting for trigger...`; perform the controlled source event.
- HTTP webhook: publishes and waits for the external caller.

Manual input values are not retained between tests. Required and invalid values block the run. For a required Yes/No input, an untouched switch is unset rather than `false`; select a value explicitly before submitting.

### Activity and Run Evidence

The Activity panel can show `Running`, `Waiting`, `Succeeded`, `Failed`, or `Canceled`. Select a run to inspect every executed node's inputs and outputs. Filter by status, refresh, or load more history.

In one historical published workflow, the accepted 20-second run showed Start `Succeeded`; Classify `Succeeded`, with raw input containing only the intended request and the expected category; only that category branch was taken; and the inline Agent `Succeeded` with all six required object fields. Two earlier runs also showed platform status `Succeeded` but contained stale expression residue or blank Agent values. A green run is transport evidence, not semantic acceptance: inspect raw inputs, branch selection, typed outputs, and no-fabrication constraints.

For a production failure, open the failed run, select the failed node, and use `Load values from previous run` to reproduce only that node when safe.

## Expose a Workflow as an Agent Tool

The workflow must:

- Use `When an agent calls the flow`
- End with `Respond to the agent`
- Have `Asynchronous response` off under the response action's Networking settings
- Be published
- Respond within the 100-second agent action limit

`Respond to the agent` networking can expose `Asynchronous response`. When on, the workflow returns `202 Accepted` and a `Location` header for retrieving final state; this makes it ineligible for the normal synchronous agent-tool contract. It does not by itself resume the original agent conversation.

In the agent, select `Tools` > `Add a tool` > `Workflows`, choose the workflow, and configure a precise description plus visible inputs and outputs. Save and test a no-call case before an approved positive invocation.

For an agent-tool failure contract, test both a controlled synchronous response and an unhandled failure. The verified tenant normalized an unhandled internal Parse JSON failure to a generic service-availability 5xx/HTTP 502 at the agent boundary; Workflow Activity retained the precise validation error. See [error handling](./error-handling.md).

For file inputs, record both raw and base64/serialized sizes. Copilot Studio's documented connector payload is 5 MB in public cloud, so a 5 MB raw file doesn't fit after base64 and JSON overhead. For files above the measured inline envelope, persist the file and return an authorized identifier or URL. Follow [file handling](./file-handling.md).

## Exit Criteria

- Intended trigger and typed inputs are visible.
- Every mapping points to the correct upstream step and type.
- Every branch, including `Other`, has a bounded outcome.
- Every fallible block has an intentional unhandled, recovered, controlled-result, canceled, or rethrown contract.
- Every reviewer path has an explicit recipient, delivery channel, input schema, timeout contract, and first-response behavior.
- Connection identities, reviewers, and destinations are recorded.
- Health center shows no errors.
- Reopening preserves the graph.
- The owning page shows the exact workflow and expected publication state.
- Approved tests show expected path, node outputs, external result, and terminal Activity state.
- Raw Activity inputs contain no stale expression text, object serialization, or hidden suffixes.
- Unavailable Monitor aggregates are recorded as propagation state and do not override Activity evidence.
- Agent-tool workflows satisfy trigger, response, synchronous, publication, and latency constraints.

## Current Sources

- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/flows-overview>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/flow-designer>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/agent-node-workflow>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/microsoft-365-copilot-node-workflow>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/classify-node-workflow>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/flows-request-for-information>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/flow-agent>
