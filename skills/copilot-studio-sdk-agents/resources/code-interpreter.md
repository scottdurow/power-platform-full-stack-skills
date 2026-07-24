# Python in a Skill — Code Interpreter

Skills do deterministic, non-guessable work by running **Python in the code interpreter sandbox**. Use it for
computation the model shouldn't approximate: data analysis, file processing, visualizations, and math.

## What the sandboxed Python can do (documented)

- **Data analysis** — statistical analysis, table joins, forecasting on structured files (CSV, Excel).
- **File processing** — create/read/update **Excel** (worksheets, cell styles, formulas), **Word**,
  **PowerPoint**, and **PDF** (create, read tables/paragraphs); process **Dataverse table data**.
- **Visualizations** — generate charts/graphs (e.g. matplotlib-style output) and images (QR codes, word
  clouds).
- **Synthetic data** — generate sample datasets and emit them as Word/Excel/PPT/PDF for download.
- **Math** — integrals, symbolic/complex computation.

After a run, code interpreter returns the **result plus the generated Python** (users can view/copy/download
the code), and can emit downloadable files.

## How it's enabled today

- Python execution is turned on via a **Prompt** tool with **Enable code interpreter** (agent-level or
  topic-level). A skill instructs the agent to call that prompt/tool for the computational step.
- A **skill package (ZIP)** may also ship `.py` supporting files alongside `SKILL.md` (see
  [`skill-contract.md`](skill-contract.md)). In a dated preview observation these packaged scripts **did
  execute** once the skill was **published** (the orchestrator exposed built-in read/write/run capabilities
  outside the Tools panel) — see probe #5 below. Draft Preview may show only a `bic:bundle` wrapper before
  publication materializes the files.

## Requirements & documented limits

| Item | Detail |
|---|---|
| **Authentication** | The agent **must use user authentication**. Direct Line with "No authentication" does **not** work with code interpreter. |
| **Licensing** | **Premium** — counts as text/generative AI (Copilot credits). |
| **Regions** | All public clouds; sovereign clouds not supported. |
| **File I/O** | **One input file and one output file per prompt**; analyzing multiple uploaded files in one prompt isn't supported. |
| **Turns** | **No multi-turn Q&A** about the same uploaded file. |
| **Developer path** | Programmatically invoked via the Dataverse **`Predict`** message (see *Code interpreter for developers*). |

## Empirical probes — VERIFY against a live agent (not fully documented)

These sandbox specifics aren't in the docs. Confirm them by creating an agent, adding a skill/prompt with
code interpreter, and asking the agent to run diagnostic Python (see the interrogation checklist). Record the
answers here when known.

| # | Question | Status |
|---|---|---|
| 1 | Python version + which packages are pre-installed (`pip list` / `help('modules')`) | **Observed (dated):** Python **3.12.9** on `Linux-6.12.8+-x86_64-with-glibc2.38`; stdlib `csv`, `hashlib`, `json`, `math`, `sqlite3`, `zipfile` present. Full pip inventory not enumerated. |
| 2 | Outbound **network access** (e.g. `requests.get`) — allowed or blocked? | **Observed blocked (dated):** outbound HTTPS egress was denied in a probe. Re-verify — don't design on network access. |
| 3 | **Filesystem persistence** across turns/messages (write then read later) | **Observed (dated):** working dir `/app` is **read-only**; `/tmp` is **writable** (write/read/delete round-trip passed). Cross-turn persistence not proven — treat sandbox state as ephemeral. |
| 4 | **Execution time / memory** limits before a cell is killed | ❓ TBD |
| 5 | Can a **skill package `.py`** be imported and called, or only inline-generated Python runs? | **Yes (dated):** a **published** skill package's `scripts/*.py` executed directly (skill-load ~327 ms); packaged-script cwd varied between `/app` and `/app/skills/<skill>`. Draft Preview may show only a `bic:bundle` wrapper — **publication materialized the files** and enabled packaged execution. |
| 6 | Can sandbox Python call **Dataverse MCP tools** (`read_query`, `upsert_skill`) directly, or only the orchestrator? | ❓ TBD |

> **Dated observations** (single preview tenant, 2026-07-16/17 on `copilotstudio.preview.microsoft.com` — re-verify
> on your surface): the values above come from a packaged-skill probe run, not from documentation. Rows 4 and 6
> remain unconfirmed. Until they are, don't promise arbitrary pip packages, network calls, cross-turn file state,
> or long-running jobs — prefer single-prompt, self-contained computations.

## When NOT to use Python

- For anything the model can state directly from instructions/knowledge — don't spin up code interpreter for
  trivial formatting.
- For **Adaptive Cards** — that's a workflow + Teams action, not Python. → [copilot-studio-sdk-workflows](../../copilot-studio-sdk-workflows/SKILL.md)
- For **Dataverse reads/writes** the agent can do via the MCP tools — call those tools, don't reimplement in
  Python. → [dataverse-mcp-wire-format.md](dataverse-mcp-wire-format.md)
