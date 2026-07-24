# Component and Scripting Catalog

Use this reference to choose, configure, and test every out-of-the-box building block in the new Copilot Studio experience, and to know exactly what has been verified in a tenant versus what still needs a project-specific test. Do not treat a visible picker entry as proof a component works; run its test plan.

## Coverage Legend

- `Verified`: a retained tenant run proved the behavior with trace or Activity evidence.
- `Configured`: saved configuration was reopened and inspected, but the full runtime contract was not executed.
- `Catalog`: the control/connection/action is visible in the picker.
- `Design`: recommended composition requiring project-specific execution.

The coverage marks below reflect retained evidence in this skill's references and memory. No new live tenant tests were run in the session that authored this catalog; where coverage is `Catalog` or `Design`, run the named test plan in the active tenant before claiming support.

## Agent Building Blocks

| Component | Purpose | Coverage | Owning reference |
| --- | --- | --- | --- |
| Instructions | Global role, scope, safety, clarification, confirmation, escalation, tool policy | Design | [agent authoring](./agent-authoring.md) |
| Knowledge (uploaded file) | Static Dataverse-indexed retrieval | Design | [file handling](./file-handling.md) |
| Knowledge (OneDrive/SharePoint) | Synchronized, permission-trimmed retrieval | Design | [file handling](./file-handling.md) |
| Knowledge (fully integrated SharePoint) | SharePoint semantic grounding | Design | [file handling](./file-handling.md) |
| Tool: connector action | Live lookup, mutation, message, file op | Configured | [workflows](./workflows.md) |
| Tool: prompt | Model transformation with typed schema and optional file output | Configured | [file handling](./file-handling.md) |
| Tool: workflow (agent-called) | Deterministic sequence returning a typed result | Verified | [workflows](./workflows.md), [error handling](./error-handling.md) |
| Tool: MCP | Model Context Protocol tool surface | Configured | [architecture](./architecture-and-design.md) |
| Code interpreter (agent chat) | Python analysis of uploaded CSV/XLSX | Design | [file handling](./file-handling.md) |
| Code interpreter (prompt tool) | One-in/one-out file transformation | Design | [file handling](./file-handling.md) |
| Agent Sandbox | Isolated Linux/Python read/glob/write/shell | Verified primitive | [file handling](./file-handling.md) |
| Connected agent | Delegated bounded specialist | Partial | [architecture](./architecture-and-design.md) |
| Inline workflow Agent node | Process-local reasoning | Configured | [error handling](./error-handling.md) |
| Memory / variables | Scoped state within a turn or workflow | Configured | [architecture](./architecture-and-design.md) |
| Generative orchestration | Adaptive planning across components | Design | [architecture](./architecture-and-design.md) |

## Verified Runtime Facts Worth Reusing

These are retained tenant observations that materially affect authoring. Rerun per agent version and channel.

### Agent Sandbox scripting

- Linux with Python 3.12.9; `/app` readable but not writable; `/tmp` writable (read/write/delete).
- Author-Preview runtime exposed read, glob, write, shell, and Python capabilities even when no business tool was attached.
- pandas, numpy, pyarrow, requests, openpyxl, pypdf, python-docx, python-pptx, matplotlib, and pillow imported.
- Outbound HTTPS was blocked in the measured author-Preview runtime.
- A generated JSON or Markdown artifact could appear as a real downloadable chat attachment.
- Sandbox disk and process state are ephemeral; never use as durable storage or a cross-agent transfer contract.

### Custom skill packaging

- Custom ZIP skills can be editor-visible and downloadable while a draft Preview sees only a `bic:bundle` wrapper; in one tenant, publication materialized all files and enabled packaged Python execution.
- Resolve packaged resources relative to the skill file, not the process working directory.
- Packaged-script working directory varied between `/app` and `/app/skills/<skill>`; do not hardcode it.
- Treat uploaded or community skill code as untrusted until scripts, resources, dependencies, and side effects are reviewed.

### Connected agents

- A connected agent requires a published same-environment specialist with `Allow other agents to connect` enabled.
- Call cards expose task, output, specialist conversation ID, and latency.
- Citation links, history, and channel behavior are not guaranteed to survive delegation; test them.

### Workflow scripting and expressions

- New workflow nodes expose `Run After` states `Succeeded`, `Failed`, `TimedOut`, `Skipped`; select failure states before clearing the sole default `Succeeded`.
- A valid Agent Message expression `@{div(1, 0)}` failed during input evaluation with `InvalidTemplate` before agent inference; input-evaluation failure is one of several distinct failure modes.
- Workflow expression functions follow the Power Automate/Logic Apps reference; no SHA-256 function was identified in the dated function list, so do not ask an Agent node to invent a digest.
- Monaco expression fields can leave hidden suffixes while reporting `Valid`; clear the whole token field before reinsertion and verify the raw input in Activity.
- Connector/function node names are renamed from the node panel header `Click to rename`; node Code view is read-only.

## Scripting Surfaces

| Surface | Language | Use | Caveat |
| --- | --- | --- | --- |
| Tool input mapping | Power Fx | Map attachments, build records, transform values | File inputs need `Custom value` + Power Fx; `Dynamically fill with AI` is not a file-mapping path |
| Workflow expressions | Workflow definition functions | Compute values, conditions, tokens | No SHA-256; validate the raw token in Activity |
| Prompt builder | Prompt schema + optional code interpreter | Structured/model output, one-in/one-out file | No multi-turn about the upload |
| Agent Sandbox | Python 3.12 + shell | Local computation, file generation | Ephemeral, network-restricted, per-version |
| Packaged skill | Python + bundled resources | Reusable procedure with assets | Untrusted until reviewed; path-relative resource resolution |

Never paste base64 into an instruction or prompt. Keep bytes in a typed parameter or storage operation and pass only text/metadata for reasoning.

## Test Plan for Each Out-of-Box Component

Run these before claiming a component is supported for a project. Each is an approved, bounded matrix; side-effecting cases require the external-effect gate.

### Instructions

1. One matching intent, one neighboring intent, one adversarial/off-scope prompt.
2. Confirmation required before an irreversible action.
3. Refusal on out-of-scope or unsafe request.
4. Measure routing across cases per [quantitative validation](./quantitative-validation.md); do not infer from one prompt.

### Knowledge (each source type)

1. Source configured and indexed.
2. Search selected the expected source.
3. Answer claims are supported by cited content.
4. A forbidden-source negative returns no leaked content.
5. Citation links survive delegation and channel rendering.
6. Sync/staleness: a changed static file does not update until re-uploaded.

### Tools (connector / prompt / workflow / MCP)

1. No-call case: an unrelated prompt does not invoke the tool.
2. Exact inputs and outputs in the trace.
3. Connection identity and destination match the contract.
4. Controlled failure returns a typed result, not a raw 5xx.
5. One call, no undocumented retry.
6. Side-effect gate before any write/send.

### Code interpreter and sandbox

1. Small exact-sum/join case with independent verification.
2. At and above the file-size and file-count limits.
3. Same-turn and next-turn file access.
4. `/app` read/write and `/tmp` write/read/delete.
5. Download, open, and hash the generated artifact.
6. Confirm outbound network behavior for the current runtime.

### Connected agent

1. Delegation confusion matrix across overlapping intents.
2. Specialist receives expected inputs and uses them, not a paraphrase.
3. Latency and call card correlation.
4. Citation/history/channel fidelity after delegation.
5. No duplicate upload or unintended external write.

### Memory / variables

1. Scope: value set in one turn/branch is visible only where intended.
2. An untouched required Yes/No is unset, not `false`.
3. Reset/clear behavior between conversations.

## Known Coverage Gaps

These remain `Catalog` or `Design` in retained evidence and need live tests before support is claimed:

- Full generative-orchestration routing measurement across a large intent set.
- MCP tool end-to-end invocation with side-effect and error contracts.
- Prompt-tool code interpreter multi-format generation across every documented output type.
- Connected-agent file/attachment propagation end to end.
- Memory persistence semantics across channels and sessions.

For each gap, build the matrix above, label results with the coverage legend, and update this catalog and memory with the exact findings.

## Exit Criteria

- Every component used in a design has a coverage label and a run test plan.
- No component is called supported because its picker entry exists.
- Scripting surfaces are validated by reading the raw token/input in Activity, not the editor's `Valid` badge.
- Coverage gaps are either tested and relabeled or explicitly declared unproven.

## Current Sources

- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/authoring-add-other-agents>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-code-interpreter-structured-data>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/code-interpreter-for-prompts>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/agent-node-workflow>
- <https://learn.microsoft.com/en-us/azure/logic-apps/workflow-definition-language-functions-reference>
