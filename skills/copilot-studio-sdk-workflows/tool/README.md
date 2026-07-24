# Workflow Debug Visualizer

A self-contained, copy-anywhere tool for inspecting **Power Automate cloud-flow runs**
— including the **AI agent steps** inside them. It downloads a run's full action
graph plus every agent's thought / tool-call timeline, and renders it in a local
web viewer. Works for **finished runs and runs still in progress**.

No install, no build step. Just PowerShell 7 + Azure CLI + a browser.

---

## What you get

- **Flow tab** — the whole run as a tree: every action, its status
  (succeeded / failed / **running** / skipped), duration, branches taken vs
  skipped, switch cases, and Foreach/Until iterations. Click any node for its
  inputs/outputs.
- **Agent steps** — any number of AI-agent steps are detected automatically.
  A dropdown in the header lets you switch between them. For each agent you get:
  - **Overview** — status, duration, tool-call totals, final structured output
  - **Timeline** — every thought and tool call in order (arguments + results,
    failures highlighted)
  - **Prompt** — the full prompt the agent received
  - **Output** — the agent's structured output
- **In-progress aware** — running actions and agents show as *Running*. Re-fetch
  (or use `-Watch`) to refresh live as steps complete.

---

## Prerequisites

| Need | How |
|---|---|
| **PowerShell 7+** (`pwsh`) | <https://aka.ms/powershell> |
| **Azure CLI** (`az`) | <https://aka.ms/azure-cli> |
| A browser | any modern one |

You must be able to open the flow's run history in the Power Automate portal
(i.e. you have access to the environment + flow).

---

## Setup (once per machine)

```powershell
# 1. Sign in (opens a browser). For a specific tenant: az login --tenant <tenant-id>
az login

# 2. Tell the tool which environment + flow to debug
pwsh ./Connect-Workflow.ps1
```

`Connect-Workflow.ps1` offers three ways to pick the flow — use whichever is easiest:

**A. Paste a portal URL** (fastest, works for any environment). Open the flow or
a run in the Power Automate portal and copy the address bar:

```powershell
pwsh ./Connect-Workflow.ps1 -Url "https://make.powerautomate.com/environments/<env>/flows/<flow>/runs/<run>"
```

**B. Interactive pick** — just run `pwsh ./Connect-Workflow.ps1` and choose your
environment, then your flow, from the numbered lists.

**C. Explicit ids:**

```powershell
pwsh ./Connect-Workflow.ps1 -EnvId <envId> -FlowId <flowId>
```

Your choice is saved to `config.json` so the other scripts know what to target.

---

## Grab logs and view them

```powershell
# See recent runs (finished AND in-progress) so you can pick one
pwsh ./Get-WorkflowRuns.ps1
pwsh ./Get-WorkflowRuns.ps1 -RunningOnly      # only runs still going

# Download a run
pwsh ./Fetch-WorkflowRun.ps1 -Latest          # most recent run
pwsh ./Fetch-WorkflowRun.ps1 -RunId <id>      # a specific run
pwsh ./Fetch-WorkflowRun.ps1 -Last 5          # the last 5 runs

# Open the viewer (browser opens automatically)
pwsh ./Serve.ps1
```

### Watching an in-progress run live

`-Watch` keeps re-downloading the run every few seconds until it finishes. Leave
the viewer open and click ↻ (top-left) to reload as new data lands.

```powershell
pwsh ./Fetch-WorkflowRun.ps1 -RunId <id> -Watch
pwsh ./Fetch-WorkflowRun.ps1 -Latest -Watch -Interval 10   # refresh every 10s
```

While an agent step is still running, its **Prompt** is already visible; the full
thought / tool-call **Timeline** appears once that step completes (Power Automate
only publishes an agent's activity log when the step finishes). The **Flow** tab
shows the live *Running* status of every step in the meantime.

### One-liner with a pasted URL

You don't even need `config.json` — any script accepts `-Url`:

```powershell
pwsh ./Fetch-WorkflowRun.ps1 -Url "https://make.powerautomate.com/environments/<env>/flows/<flow>/runs/<run>" -Watch
```

---

## Using the viewer

- **Run** dropdown (top-left) — switch between downloaded runs.
- **Agent** dropdown (next to it) — switch between the agent steps in the run.
  Shows each agent's name and status. Hidden when a run has no agent steps.
- **↻** — reload the run list after a fresh fetch.
- **Flow tab** — click any node to see its inputs/outputs. Agent nodes have an
  **Open agent timeline →** button that jumps straight to that agent's Timeline.
- Theme toggle (moon icon) and the URL hash (`#<runId>`) are remembered.

---

## Moving to another PC

Copy the whole `workflow-debug-visualizer` folder. On the new machine:

```powershell
az login
pwsh ./Connect-Workflow.ps1      # pick env + flow again (config.json is per-machine)
pwsh ./Fetch-WorkflowRun.ps1 -Latest
pwsh ./Serve.ps1
```

`config.json` and the `traces/` folder are machine-local and are not required to
copy — re-create them with the commands above.

---

## Files

| File | Purpose |
|---|---|
| `Connect-Workflow.ps1` | Sign in + choose environment/flow → writes `config.json` |
| `Get-WorkflowRuns.ps1` | List recent runs with status (find in-progress ones) |
| `Fetch-WorkflowRun.ps1` | Download a run's full graph + all agent timelines (`-Watch` for live) |
| `Serve.ps1` | Local web server for the viewer |
| `viewer.html` | The viewer UI (single file) |
| `_WdvCommon.ps1` | Shared helpers (dot-sourced by the scripts) |
| `config.json` | Your saved environment + flow (created by `Connect-Workflow.ps1`) |
| `traces/` | Downloaded run data (created by `Fetch-WorkflowRun.ps1`) |

---

## Troubleshooting

- **"Azure CLI ('az') is not installed"** — install it (link above), then `az login`.
- **"Could not acquire a Power Automate token"** — run `az login`. For another
  tenant: `az login --tenant <tenant-id>`.
- **No flows listed in the picker** — solution-owned flows aren't always returned
  for your account. Choose `[0]` and paste the flow id, or use `-Url`.
- **Port already in use** — `pwsh ./Serve.ps1 -Port 8766`.
- **Viewer shows "no traces"** — run a `Fetch-WorkflowRun.ps1` command first, then
  click ↻.
- **An agent step shows "still in progress"** — that's expected while it runs;
  re-fetch with `-Watch` and the timeline fills in when the step finishes.
