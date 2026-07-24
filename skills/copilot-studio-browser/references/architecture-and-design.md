# Architecture and Component Selection

Use this reference before choosing instructions, knowledge, tools, skills, connected agents, inline agents, or deterministic workflows. It defines the modern-agent design vocabulary and component-selection decisions for the new experience, backed by browser/runtime evidence.

## Runtime Model

A modern agent uses an adaptive loop:

1. Observe the user request and available conversation context.
2. Decide whether to answer, clarify, retrieve knowledge, call a tool, invoke a skill, delegate, or stop.
3. Execute one or more bounded actions.
4. Observe outputs and errors.
5. Replan until the task reaches a terminal outcome.

This is not a deterministic topic graph. Instructions and component descriptions influence planning; they do not guarantee a fixed route. Use workflows for fixed sequences and business rules.

## Component Decision Tree

Classify each requirement by the job it must perform:

| Requirement | Preferred component | Evidence required |
| --- | --- | --- |
| Global role, scope, style, safety, clarification, confirmation, escalation, or tool policy | Instructions | Preview and evaluation cases across every affected intent |
| Searchable facts, policy, reference material, or source-backed answers | Knowledge | Source-specific retrieval, citation precision, forbidden-source negatives |
| Live lookup, API call, mutation, message, file operation, or deterministic computation | Tool | Exact inputs/outputs, connection identity, no-call case, side-effect gate |
| Reusable multistep procedure or expert method | Skill | Matching, neighboring, adversarial routing, required output assertions |
| Complex local transformation, parsing, charting, or document generation | Skill with packaged Python/resources | Package integrity, runtime execution, generated-artifact verification |
| Fixed branching, looping, waiting, review, compensation, or integration sequence | Workflow | Node inputs/outputs, branch states, error paths, terminal Activity run |
| Bounded specialist domain reused by several parents | Published connected agent | Delegation confusion matrix, latency, source/output fidelity |
| Process-local reasoning that is not independently reusable | Inline workflow Agent | Full-run token propagation, output schema, error and timeout behavior |

Do not accept the component named in a business request without checking the underlying job. A procedure document can be searchable knowledge when users ask factual questions, or a skill plus file-retrieval tool when the agent must guide the complete procedure step by step.

## Agent Versus Workflow

Use a workflow when inputs, transitions, outputs, and failure handling are known. Use an Agent or AI node when interpretation, synthesis, semantic classification, or adaptive tool selection is required.

Mixed designs should keep deterministic guarantees outside the model:

- Validate types and required values before AI inference.
- Put irreversible actions behind explicit confirmation or human review.
- Use strict structured output before deterministic branching or writes.
- Persist durable business state outside the conversation when work can outlive one turn.
- Treat retries as unsafe until the operation is idempotent.

## Inline Versus Published Agent

Choose an inline Agent when its reasoning belongs only to one workflow, its inputs come from that workflow, and it has no independent release lifecycle. Choose a published Agent when several workflows or agents need the capability, it needs its own evaluation/release evidence, or users can interact with it directly.

Choose a connected agent only when the specialist has a clear, nonoverlapping domain. The parent owns the conversation and delegates a bounded task. Do not assume connected-agent citation links, history, or channel behavior survive delegation; test them.

## Skills Effectiveness

Prefer curated, focused skills over speculative or comprehensive packages:

- Add a skill only when a repeatable procedure materially constrains behavior.
- Put facts in knowledge, not in a skill merely to force loading.
- Prefer several small, nonoverlapping skills over one mega-skill.
- Keep tool operations atomic and let a skill coordinate them when sequencing matters.
- Resolve packaged resources relative to the skill file, not the process working directory.
- Treat uploaded or community skill code as untrusted until scripts, resources, dependencies, and side effects are reviewed.

Measure skill routing; do not infer effectiveness from one successful prompt. Follow [quantitative validation](./quantitative-validation.md).

## Knowledge Retrieval Model

Modern retrieval can search snippets, rank documents, fetch full files into the sandbox, preprocess them, and reuse conversation-local results. Separate these claims:

1. Source configured and indexed.
2. Search selected the expected source.
3. Full content was fetched and analyzed.
4. Answer claims are supported by cited content.
5. Citation links remain usable after delegation and channel rendering.

Do not claim cache reuse or preprocessing details unless the trace or source documentation proves them in the active runtime.

## Sandbox and File Generation

The Agent Sandbox is an isolated Linux/Python workspace for local computation and file generation. Treat runtime, package materialization, libraries, writable paths, network access, and output delivery as separate capabilities.

For user uploads, code interpreter, sandbox attachments, workflow bytes, connector envelopes, durable storage, and large-file architecture, follow [file handling](./file-handling.md). Do not treat a downloadable Preview attachment as proof that the same bytes cross an Agent node, connected-agent call, workflow response, or released channel.

Verify quantitatively:

- Python and OS versions
- Import success for every required package
- Read/write/delete behavior in intended paths
- Outbound network behavior
- CPU, file, process, memory, and wall-clock constraints when visible
- Generated file type, size, digest, and successful download/open
- Maker Preview, end-user Preview, and each released channel separately

Use approved tools for external systems. Do not rely on sandbox internet access.

## Reusable Architecture Patterns

These multi-component patterns are reusable building blocks, not mandatory topology:

- Parent orchestrator with policy and inventory specialists
- Parent-owned MCP tools plus connected-agent MCP tools
- Read-before-write and identity verification before mutation
- Alternate-key lookup after an initial miss
- Parallel independent retrieval before asking one gating clarification
- Tool outputs passed into Python skills for exact calculations and artifacts
- Policy grounding before a recommendation or irreversible action
- Generated PNG/PDF as an auditable deliverable

For a new design, state which pattern is used and define measurable acceptance values.

## Classic Concepts and Their Modern Replacements

These classic constructs have no direct equivalent in the new adaptive-loop experience and require architectural replacement. For the full migration procedure, follow [classic migration](./classic-migration.md).

| Classic concept | Replacement decision |
| --- | --- |
| Deterministic conversational topic | Skill, tool, workflow, or instructions depending on the required interaction |
| Power Fx as an agent construct | Workflow expression, deterministic function/tool, or packaged Python |
| Global/topic variable | Conversation context, Memory, Dataverse, workflow variable, tool output, or derived sandbox value according to lifetime |
| Agent flow used as a topic | Workflow tool; it is deterministic execution, not conversation structure |
| Fallback topic | Instructions, knowledge boundaries, clarification, refusal, escalation, and evaluations |

Verify the active authoring surface before migrating a specific construct.

## Quality Gate

Before implementation or release, answer every row:

| Check | Required answer |
| --- | --- |
| Scope clarity | One bounded job and explicit exclusions |
| Instruction clarity | Global rules separated from task procedures |
| Knowledge grounding | Every factual source identified, scoped, and tested |
| Tool necessity | Every tool performs live access, mutation, or deterministic execution |
| Skill quality | Every skill is a focused reusable procedure |
| Side-effect safety | Confirmation/review and idempotency defined for every write |
| Determinism | Fixed business rules implemented outside free-form prompts |
| Overlap | Routing boundaries measurable across tools, skills, and specialists |
| Missing integrations | Unknown systems and manual steps listed as open gaps |
| Evaluation | Fixed cases, profiles, models, thresholds, and hard assertions defined |
