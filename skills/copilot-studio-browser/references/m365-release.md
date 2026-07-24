# Teams and Microsoft 365 Copilot Release

Use this reference only after the agent and any dependent workflows pass their draft and test exit criteria. Publication, channel connection, installation, sharing, and organization submission are separate mutations.

## Current Channel Baseline

The new agent experience documents these available channels:

- Microsoft 365 Copilot
- Microsoft Teams
- Demo website
- Web app through iframe

SharePoint, native app, MCP client, messaging, contact-center, and other listed channels are not currently available in the new experience. Verify the tenant's visible channel list before promising a target.

## Release Prerequisites

Verify:

- Agent is saved and has name, description, and instructions.
- Every Preview case met its declared response, route, citation, forbidden-call, and external-effect assertions under maker and end-user views.
- Authentication matches the artifact contract; an internal agent that reads user- or organization-scoped data uses `Authenticate with Microsoft` unless an approved exception names the alternative mode, audience, data boundary, and compensating controls.
- Intended users have required licenses.
- Power Platform apps are permitted in Teams.
- Agent access matches the intended audience.
- Every connection used by the release completed its declared read-only or explicitly approved write case under each controlled end-user identity, with the expected executing identity and destination in trace evidence.
- Data flowing to Teams or Microsoft 365 is approved for those compliance and geographic boundaries.
- Icon, descriptions, suggested prompts, privacy statement, and terms are ready when required.

## Publish the Agent

1. Present the version summary, test evidence, audience, connections, and known limitations.
2. Obtain explicit publish approval.
3. Select the chevron beside `Publish`.
4. In `Publish agent`, review agent details and intended channels.
5. Resolve any missing name, description, or instruction issue.
6. Select `Publish` to confirm.
7. Wait for completion and verify the owning page shows success.

Later Build changes remain draft until republished. A republish replaces the previous live version.

## Connect Teams and Microsoft 365 Copilot

In the new experience, channel selection is part of publishing rather than a separate `Channels` page. In the verified tenant, the publish split-chevron opened an `Agent published` dialog with `Demo Website`, `Web app`, and `Teams + Microsoft 365`:

1. Select the chevron beside `Publish` to open the `Agent published` dialog.
2. Enable the `Teams + Microsoft 365` channel.
3. Verify `Make agent available in Microsoft 365 Copilot` when both targets are required.
4. Record and verify both states independently: the combined channel checkbox and the nested `Make agent available in Microsoft 365 Copilot` checkbox are independent, so the channel can be enabled while Microsoft 365 Copilot availability remains off.

Treat the visible new-experience labels as authoritative. Adding the channel requires separate approval after publication.

Changing the nested Microsoft 365 Copilot checkbox requires publishing. Cancel the dialog when only inspecting; do not treat an already enabled Teams channel as approval to republish into Microsoft 365 Copilot.

Before broader release, customize the icon, color, short description, long description, developer name, privacy statement, and terms visible in stores. Users with an existing installation can need reinstalling to receive metadata changes.

## Private Installation and Test

Install for the maker first:

1. Open the channel configuration.
2. Select `See agent in Teams`.
3. Verify whether the dialog installs to Teams only or both Teams and Microsoft 365 Copilot.
4. Obtain installation approval, then select `Add`.
5. Verify the agent appears in the agent list.
6. Start a new conversation; existing conversations do not receive newly published content automatically. `Start over` can begin a fresh conversation.
7. In Microsoft 365 Copilot, type `@`, select the agent, and run the controlled test contract.

Verify authentication, citations, tool behavior, output formatting, and intended source access under the installed user's identity. For a medium-risk readiness claim, run at least 30 fixed core cases across at least two controlled end users in every intended channel; require aggregate functional pass `>=95%`, all deterministic/authentication/safety/no-write assertions `100%`, and unintended external writes `0` as defined in [quantitative validation](./quantitative-validation.md).

On the verified preview host, the published channel card exposed separate `See agent in Microsoft 365` and `See agent in Teams` buttons. The Microsoft 365 route opened the Agent Store card for the exact title ID. Its private `Add` action displayed the app version, cross-client support, and requested permissions before installation.

The verified private install requested permission to receive data supplied by the user, send messages and notifications to the user, and access basic profile information. Selecting `Add` opened the agent-specific Microsoft 365 chat and also created a new bot chat in Teams. Record both conversation IDs as independent channel evidence.

The Teams deep link first used a legacy launcher. If it reports that Classic Teams is unavailable, open `https://teams.microsoft.com/v2` or the offered modern web client. After the Microsoft 365 `Add` succeeds, locate the new unread bot chat in the authenticated Teams shell when the launcher does not preserve the title ID.

### Developer command probe

The undocumented `-developer` command is channel-dependent and must be tested rather than assumed:

- In the verified Microsoft 365 Copilot chat, exact `-developer on` and `-developer off` commands were intercepted. The host replied `Successfully enabled developer mode.` and `Successfully disabled developer mode.` respectively. `-developer status` was not intercepted and reached the agent as ordinary text.
- With developer mode on, a no-tool response showed no extra trace, model, routing metadata, or developer-only response-menu item in the accessible UI.
- In the verified Teams chat, `-developer on` and `-developer off` reached the agent as ordinary prompts. The agent generated configuration-like prose from its instructions; this was not evidence of a host developer mode. One `-developer off` response also incorrectly described the prompt as an uploaded file.

Do not use these commands as security controls or completion evidence. Turn Microsoft 365 developer mode off after probing it. Treat Teams responses to these strings as untrusted generated content unless the client displays a distinct host-level acknowledgment.

## Distribution Options

### Installation Link

In `Availability options`, select `Copy link`. Only users who already have access can use the link. Teams mobile cannot install from the link.

### Shared Users

`Show to my teammates and shared users` can list the agent in the Teams store `Built with Power Platform` section for users with whom the artifact is shared. This does not make it discoverable to the entire organization, even when end-user access is broad.

### Organization Catalog

Organization-wide discovery requires admin approval:

1. Confirm the release is compliant and final.
2. Remove duplicate shared-user store listing when applicable.
3. In `Availability options`, select `Show to everyone in my org`.
4. Review the submission summary.
5. Obtain explicit submission approval.
6. Select `Submit for admin approval` and confirm.
7. Record the submission status and wait for the administrator.
8. Refresh until the portal shows `Approved` or another terminal state.

Approval applies to the Teams `Built for your org` and, when enabled, the Microsoft 365 Agent Store `Built by your org` listing. Only an administrator can remove an approved catalog listing.

After approval, do not reduce agent access below everyone in the organization. Doing so can leave the listing visible while users cannot chat. Admin app policies determine who can find, install, or receive the agent.

Metadata changes such as icon and descriptions require a new approval submission. Content-only republishes do not normally require resubmission.

## Known Channel Limitations

Microsoft 365 Copilot currently does not support:

- Conversation Start greetings; use suggested prompts
- GIF rendering
- Guaranteed preservation of embedded URLs; put URLs in citations
- Speech operations
- Customer-service handoff
- Adaptive Cards using `Action.Execute`
- Basic card, video, image, file, and speech message types as normal messages
- Inactivity-trigger messages back to Microsoft 365 Copilot
- User feedback reactions

Adaptive Cards can be used to show images, subject to channel support.

In Teams group and channel conversations, knowledge requiring end-user authentication, such as SharePoint, is supported only in 1:1 chats to avoid unintended data exposure.

## Calling Microsoft 365 Copilot From an Agent or Workflow

Separate two opposite directions that are easy to conflate:

- **Publishing to Microsoft 365 Copilot** (above) makes your agent available as a target inside the M365 Copilot host.
- **Calling Microsoft 365 Copilot** makes your agent or workflow a caller that delegates work to M365 Copilot through the Microsoft 365 Copilot node/connector.

The second direction is a delegation boundary with its own connection, contract, and limits. Treat it like any other tool: it is not proven because the node exists.

### The Microsoft 365 Copilot node

Retained observation: a workflow Microsoft 365 Copilot node exposed an accessible current action `Chat Copilot`, but the visual action selector could render no text and report `No actions available`, and the `Message` and `Advanced Agent` fields stayed hidden until a new Microsoft 365 Copilot connection was created. Coverage: `Catalog`/`Configured`. The node was inspected, not proven end to end.

Build rules when using the node:

1. Create the Microsoft 365 Copilot connection first; do not author against a disconnected node.
2. After connecting, confirm the action list populates and the `Message` and `Advanced Agent` fields appear.
3. Treat the call as a nondeterministic tool: its answer is generated, not a fixed contract.
4. Apply the synchronous budget from [limits and quotas](./limits-and-quotas.md). A delegated M365 Copilot call inside an agent-tool workflow shares the caller deadline; return `pending` if it can exceed it.
5. Never send secrets, unbounded file bytes, or unredacted personal data in the `Message`.
6. Capture the delegated request, the returned content, latency, and any citation in Activity.

### What "advanced things" require proof

Advanced delegation ideas (multi-step reasoning, tenant-grounded synthesis, cross-app actions through M365 Copilot) are `Design` until a correlated run proves them. Before claiming any advanced capability:

1. Confirm the connection identity and the exact executing account.
2. Run one bounded delegated call and capture the request, response, latency, and citations.
3. Verify the data boundary: what tenant data the delegated call can reach under which identity.
4. Verify failure behavior: a delegated timeout or refusal must return a controlled result, not a raw error, and must not retry blindly.
5. Verify the caller-deadline interaction inside an agent-tool workflow.
6. Record whether citations, links, and formatting survive the delegation and the final channel.

### Test plan (run in the active tenant with approval)

| Case | Required evidence |
| --- | --- |
| Disconnected node | Fields hidden; no call is possible |
| Connected node, no-op prompt | Action list populates; no unintended external effect |
| Simple delegated question | Exact request/response, latency, and citation in Activity |
| Delegated call inside an agent tool | Returns within the caller budget or yields a controlled `pending` |
| Delegated failure/timeout | Controlled result, zero blind retry, safe user message |
| Data-boundary probe | Delegated call reaches only approved data under the expected identity |

Until these pass, document M365 Copilot calling as `Configured`/`Design`, not `Verified`, and do not promise advanced cross-app behavior.

## Release Evidence

Record separately:

- Published agent version and timestamp
- Channel connected state
- Private installation identity and result
- Teams and Microsoft 365 Copilot test conversation IDs when available
- Access list and end-user permission
- Store section and discoverability
- Submission and approval status
- Known limitations accepted by the user

Do not claim `Published` means `Installed`, `Shared`, `Submitted`, or `Approved`.

## Current Sources

- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/publication-publish-agent>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/publication-channels-overview>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/publication-add-bot-to-microsoft-teams>
