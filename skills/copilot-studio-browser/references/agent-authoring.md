# Agent Authoring in the New Experience

Use this reference for agent creation and the Build tab. The Build surface is natural-language-first and uses enhanced orchestration rather than classic topic graphs.

## Create or Open an Agent

To create:

1. On `Home`, select the `Agent` tile, or select `Agents` and then `New Agent`.
2. Verify the designer opens on `Build` with the name field focused.
3. Enter the intended display name.
4. Before first save, open `...` > `Settings` > `Agent details` and verify primary language, solution, and schema name.
5. Add initial instructions.
6. Select the `Save` icon.

The first successful save creates the artifact and makes `Share`, `Preview`, and `Evaluate` available. Reopen the agent and verify its identity before adding components.

### Natural-Language Multi-Artifact Authoring

Home's `Describe what you want to build` input can open `/build`, an agentic authoring chat with a container connection, visible build steps, an Artifacts panel, and a `Keep it` confirmation boundary.

Before selecting `Keep it`:

1. Inspect every proposed artifact and its Settings.
2. Verify schema name, solution, language, components, and instructions.
3. Compare schema identity with the saved artifact when the request is an edit.
4. Dismiss the proposal when a follow-up request rebuilds a new identity instead of modifying the saved artifact.

In the verified tenant, an initial natural-language build saved correctly, but a later edit reasoned that it lacked the prior artifact reference and proposed a different generated schema name. The proposal summary still described the change as an update. Do not trust that prose alone; schema identity is the discriminating check.

## Build Surface

The Build tab has an instructions editor and components panel.

### Identity and Instructions

Configure:

- Display name
- Agent icon and colors; uploaded icons must be PNG and no larger than 100 KB
- Purpose, role, tone, goals, and response style
- Explicit in-scope and out-of-scope tasks
- Data and tool-use boundaries
- Ambiguity, failure, refusal, escalation, and confirmation behavior
- Expected output shapes when downstream systems depend on them

The rich-text editor supports bold, italic, lists, block quotes, inline code, and links. Save and test instructions iteratively rather than adding every behavior at once.

`Verified` reliability lesson: when the agent must process a fixed set exhaustively (score N weighted criteria, list every role), a single combined pass can silently drop an item — a live scoring run omitted one of five criteria, so the weighted total came to 60 instead of 100. Add an explicit completeness rule to the instructions or skill: enumerate every item, self-check a checksum (for example, weights must sum to 100), and use only the fixed label/level set. Validate it in `Preview` with a case whose correct answer has a known total.

Treat instructions as formatted natural language. Do not place Power Fx, slash mentions, or runtime variable references in instructions; put executable or dynamic behavior in tools, skills, or workflows. If the portal exposes a character counter or validation rule, obey the visible limit instead of assuming an older documented value.

Use [architecture and design](./architecture-and-design.md) before deciding that a requirement belongs in instructions. Global behavior belongs here; reusable procedures belong in skills, searchable facts in knowledge, live/deterministic execution in tools, and fixed process control in workflows.

### Model

Select `Build` > `Model`, choose an available model, and save. Record the exact model and release status.

- Compare models with a fixed dataset rather than labeling one faster or more capable from isolated runs. Follow [quantitative validation](./quantitative-validation.md).
- Do not use experimental or preview models for production.
- External and preview models can require environment, provider, and cross-region admin settings.
- Never assume a default model name; verify the selected value in the tenant.

A read-only picker inspection found 12 enabled models in three groups: seven managed GPT models, four Anthropic models, and one Mistral model. Badges were 2 `Preview`, 4 `Experimental`, and 6 unbadged. The selected default was Claude Sonnet 4.6. The picker offered qualitative task-fit text only; it exposed no price, capacity cost, token/context size, or latency values. Treat names and badges as catalog evidence and use [quantitative validation](./quantitative-validation.md) for selection.

### Microsoft IQ

Microsoft IQ provides Work IQ, Fabric IQ, and Foundry IQ categories. Work IQ reads Microsoft 365 context through the Agent 365 MCP gateway.

On the verified preview host, `Add Microsoft IQ` exposed Work IQ, Fabric IQ, and Foundry IQ. Work IQ used one preview switch whose note stated that enabling it adds `Work IQ Copilot MCP` and `Work IQ User MCP`; source-specific Work IQ MCPs were available separately under `Tools` > `Model Context Protocol (MCP)`. Fabric IQ and Foundry IQ had separate `Add` actions. Inspect both Microsoft IQ and Tools before concluding a source is unavailable.

Documented Work IQ sources include:

- Mail
- Calendar
- Teams
- OneDrive and SharePoint
- User profile and people
- Microsoft 365 Copilot Search
- SharePoint Lists

`User Profile` and `Microsoft 365 Copilot Search` are on by default when Microsoft IQ is enabled. Add only the sources required by the contract. Current Work IQ sources are documented as read capabilities, not write tools. MCP tool names and parameters can change during preview, so avoid hard-coded dependencies.

### Knowledge

Select `Build` > `Knowledge` and add one source at a time. The visible picker can include:

- Upload file
- Public websites
- SharePoint (Work IQ)
- Azure AI Search
- Dataverse
- Dynamics 365
- Salesforce
- ServiceNow
- Azure SQL
- Additional tenant suggestions

Earlier SDK references treated Dataverse knowledge as unavailable, while the new-experience documentation lists it in the agent knowledge picker. Do not settle that drift by assumption: verify it is present and functional in the active tenant with a source-specific Preview answer and citation. When absent or nonfunctional, use an approved Dataverse MCP or workflow tool instead.

The verified browser picker split sources into `Featured` and `Advanced`. Featured exposed file upload, public websites, SharePoint, and OneDrive for Business. Advanced had no available connections; `Filter knowledge sources` > `Show unavailable` revealed disabled Confluence, Azure DevOps Wiki, Azure DevOps Work Items, and Jira. Treat this as tenant evidence, not a universal catalog.

In the verified tenant, an exact SharePoint site URL resolved without a new connection prompt, created a source with `Ready` status, and was available only to authenticated end users. A source-specific Preview prompt issued parallel knowledge searches, downloaded relevant DOCX files into the sandbox, loaded the built-in DOCX analyzer, and returned inline citations plus direct SharePoint links. Advanced source filtering was visible but disabled.

Availability and authorization are environment-dependent. Verify every exact source identity, scope, connection, indexing state, and source-specific Preview answer with citation. The new experience has no general-knowledge toggle; access is controlled through configured sources.

### Tools

The documented core tool types are:

- Connectors for known services
- MCP servers for standardized custom or internal capabilities
- Workflows for deterministic multistep processes

Some tenants can expose REST API authoring in the picker. Inspect the visible options instead of assuming availability.

The verified `Add a tool` dialog used `Featured`, `Model Context Protocol (MCP)`, `Connectors`, and `Workflows` tabs. Its MCP catalog included Work IQ services, Microsoft Dataverse MCP Server, Foundry IQ, Fabric IQ, Dynamics servers, and tenant-installed MCP servers. Search within the MCP tab because a broad featured list can omit the intended server.

Connection state is server-specific. In the historical sandbox, one tenant-installed MCP server had an existing checked connection, while Microsoft Dataverse MCP Server showed `Not connected`, disabled Add, and offered only `Create new connection`. Inspecting a catalog entry does not authorize a new connection.

For each tool:

1. Inspect its operations before authorizing it.
2. Record connection identity and read/write scope.
3. Configure a specific description so orchestration knows when to call it.
4. Test a rejection or no-call case before a positive invocation.
5. Require approval before a write-capable Preview invocation.

Before release, measure each tool with positive, neighboring-negative, and adversarial prompts. Record true-positive, false-positive, wrong-tool, duplicate-call, retry, and latency results as defined in [quantitative validation](./quantitative-validation.md).

For workflow tools, define the calling contract for controlled failure, unhandled failure, and retry before testing. A successful transport can contain a typed business failure, while an unhandled workflow error can be normalized to a generic 5xx in the agent trace. Follow [error handling](./error-handling.md) and instruct the agent not to retry unless the workflow marks the result retryable and the operation is idempotent.

For agent-driven human review, prefer a dedicated workflow tool with explicit reviewer, channel, typed outputs, one-call/no-retry instructions, and a neighboring no-call case. A synchronous agent tool can time out before a human responds; inline-Agent `Request human assistance` can deliver email but did not resume its callback in the verified workflow-agents channel. Follow [human in the loop](./human-in-the-loop.md).

For proactive outreach, use an explicit workflow connector and record its posting identity. The verified Teams connector could post as `Microsoft Copilot Studio agent` or `Flow bot`; no autonomous-agent schedule or resume-conversation control was present in Agent Build. Treat notification delivery and conversational re-entry as separate contracts.

### Skills

Skills are reusable task-specific instructions selected by description. In `Build` > `Skills`, create a skill in the portal, browse available skills, or select `Upload a skill`.

Accepted uploads:

- A Markdown file with YAML front matter containing `name` and `description`, followed by instructions
- A ZIP package containing `SKILL.md` and optional scripts, templates, or reference documents

On `copilotstudio.preview.microsoft.com`, the verified upload control accepted `.md` and `.zip`. It required either a `SKILL.md` file or a ZIP package containing `SKILL.md`. The production host exposed a narrower `.md`-only control during comparison; treat that as another reason to verify the hostname before authoring skills.

Upload once, wait for validation, verify the skill name and description, save the agent, and run a versioned matching/neighboring/adversarial routing set. A skill can guide use of tools and knowledge but is distinct from the external capability itself. Prefer focused curated procedures; do not add a mega-skill or factual dump when instructions, knowledge, or a tool is the clearer component.

For a ZIP, also open the saved skill detail and verify its complete file tree. Use Download when available and compare normalized per-file hashes with the local package. Editor visibility does not prove runtime materialization.

The verified draft Preview loaded a custom skill wrapper containing name, description, and a `bic:bundle` reference, but the referenced ZIP was absent from accessible runtime directories. After the agent was published, the same Preview surface materialized all packaged files and executed the Python script successfully. Record wrapper load, publication, bundle resolution, script execution, and channel execution as separate states.

Packaged script invocations reported different current working directories (`/app` and `/app/skills/<skill-name>`). Scripts must resolve packaged resources relative to their own file path. Do not rely on the process working directory.

The author-Preview runtime can expose built-in sandbox capabilities such as read, glob, write, and `bash` even when the agent's Tools panel is empty. These are platform authoring/runtime capabilities, not configured business tools. Do not inventory them as attached tools or assume they exist in every channel.

### Connected Agents

A connected agent must:

- Be a new-experience Copilot Studio agent in the same environment
- Be published and configured with `Allow other agents to connect`
- Be owned by the current maker or shared with them

Select `Build` > `Connected agents`, choose the specialist, add a routing description with explicit included and excluded intents, and select `Connect`. For the initial wiring check, run one declared positive case that must delegate and one declared neighboring-negative case that must remain with the primary agent; inspect both traces.

`Verified` failure mode: a specialist's routing description that was too broad made the orchestrator **over-delegate** — it handed ordinary in-scope lookups and matching to the specialist, including a trivial question the primary could answer directly (`how many criteria does J1004 have?`). Scoping the description to the specialist's actual job (interview preparation only) stopped the misrouting. The connecting description is the delegation trigger, so state the narrow included intents and the excluded ones explicitly, and always run a neighboring-negative Preview case that must stay with the primary.

Do not use the two-case wiring check as release evidence. For release, publish a confusion matrix with at least 15 cases per specialist and 15 primary-only cases. Require the project's declared thresholds; the starting thresholds are true-positive rate `>=95%`, false-positive rate `<=5%`, wrong or double delegation `<=2%`, forbidden writes `0`, and unapproved duplicate calls `0`. Follow [quantitative validation](./quantitative-validation.md).

The verified trace rendered a connected-agent call as an expandable card with task input, response output, specialist conversation ID, and latency. A SharePoint-grounded delegation took 67.5 seconds and preserved source links. Treat delegation latency and source fidelity as part of the contract, not just whether a handoff occurred.

### Memory

`Build` > `Memory` controls persistent memory. Microsoft source documentation describes per-user/per-agent isolation, deletion after 28 inactive days, and disabling Memory without deleting stored memories.

- Each user has a separate tenant-scoped memory folder for the agent.
- Memories are deleted after 28 days without user activity for that agent.
- Turning Memory off prevents use but does not delete stored memories.
- Users can view or delete all memories in the memory portal and can request specific updates or deletion in chat.

These are source-documented claims, not observations from the inspected toggle. The UI showed only `Memory`, `Preview`, `Remember interactions, workflows and context for improved results.`, and an off `Enable memory` switch. It exposed no retention duration, inactivity rule, isolation statement, memory-portal link, view/delete control, or disabled-memory data behavior.

Enable Memory only when persistent personalization is necessary, disclosed, and covered by retention policy. Use synthetic identities for testing. Deleting memories requires explicit approval.

## Agent Settings

Open `...` > `Settings`. The documented tabs are:

- `Agent details`: schema name, solution, primary language; first-save identity
- `AI & behavior`: `Allow other agents to connect` and moderation level from Minimum through Maximum
- `Safety & access`: authentication, web channel security, and user feedback
- `Greeting & prompts`: greeting message and suggested prompts

For internal Microsoft 365 scenarios, prefer `Authenticate with Microsoft`. Never display or record web channel secrets.

Settings changes require save and publication before end users receive them.

## Saved-Draft Exit Checks

- Correct agent, environment, owner, solution, schema, language, and model are visible.
- Instructions include task, boundaries, failure behavior, and confirmation rules.
- Every knowledge source, Microsoft IQ source, skill, tool, and connected agent matches the contract.
- Connection identities and scopes are recorded without secrets.
- Memory and authentication are intentional.
- Save completed, and reopening the agent preserves the configuration.
- No publication or sharing is implied by a saved draft.

## Current Sources

- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/build-overview>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/authoring-instructions>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/knowledge-add-existing-copilot>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/tools-available>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/skills-overview>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/microsoft-iq-sources>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/memory-overview>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/add-agent-connected>
