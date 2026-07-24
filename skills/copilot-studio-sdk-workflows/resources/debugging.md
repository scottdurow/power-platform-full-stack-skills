# Power Automate Run API + Agent-Step Detection

The reference the tool is built on. Use it to script your own run queries or extend the viewer. Verified
2026-06-25.

## Auth

- Resource: **`https://service.flow.microsoft.com/`**. Get a token with Azure CLI:
  `az account get-access-token --resource https://service.flow.microsoft.com/ --query accessToken -o tsv`
  (run `az login`, or `az login --tenant <tenant-id>` for another tenant).
- Send it as `Authorization: Bearer <token>` on the `api.flow.microsoft.com` calls below.

## Endpoints

Base (per flow):
`https://api.flow.microsoft.com/providers/Microsoft.ProcessSimple/environments/{env}/flows/{flow}`

| Purpose | Call |
|---|---|
| List environments | `.../environments?api-version=2016-11-01` |
| List flows (maker; may miss solution flows) | `.../environments/{env}/flows?api-version=2016-11-01&$top=N` |
| List runs | `{base}/runs?api-version=2016-11-01&$top=N` → `value[].name` = runId; `properties.status/startTime/endTime` |
| Flat actions of a run (paged via `nextLink`) | `{base}/runs/{run}/actions?api-version=2016-11-01` |
| Per-action input/output bodies | `action.properties.inputsLink.uri` / `outputsLink.uri` — **plain GET, no auth header** (SAS URLs) |
| Loop iterations | `{base}/runs/{run}/actions/{name}/repetitions?api-version=2016-11-01` |
| Flow definition | `{base}?api-version=2016-11-01&$expand=properties.definition` |

Notes:

- Input/output links exist once a step **starts**; **outputs** only after it **completes**. An in-progress
  agent has inputs/prompt but no activity log yet.
- The portal URL carries the ids: regex `environments/([^/]+)`, `flows/([^/]+)`, `runs/([^/]+)`.

## AI-agent step detection (generic, any flow)

In the flow **definition**, an agent node is:

- `type: OpenApiConnection` with `inputs.host.apiId` matching **`agentnode`**
  (`/providers/Microsoft.PowerApps/apis/shared_agentnode`, operationId `InvokeDefinition`), **OR**
- `metadata.nodeId` starts with **`agent-`**.

The agent's activity log lives in the action's **outputs body**:

- `body.activities[]` — entities of type **`thought`** (status `complete`) and **`toolCall`** (status
  `started`/`completed`, paired by `toolCallId`).
- Final result: **`body.structuredOutput`**.
- Prompt: inputs **`parameters['body/message']`**.

## How the tool stores a run

`Fetch-WorkflowRun.ps1` downloads all agents →
`traces/<run>/agents/<name>.{action,inputs,outputs}.json` + `agents/index.json`
(`{agents:[{name,status,statusCode,start,end}], primary}`). The default/primary agent is picked by an
interest score (failed > running > succeeded > skipped, newest within tier).

`-Watch` re-fetches every `Interval` seconds until the run status is terminal
(Succeeded/Failed/Cancelled/Aborted/Skipped/TimedOut/Faulted).

## Gotchas

- **PowerShell single-element array → scalar** when it's a JSON property: wrap `@($arr)` before
  `ConvertTo-Json`.
- **Solution-owned flows** aren't always returned by the flows list for your account — paste the flow id or a
  `-Url` instead.
- **SAS body links** are fetched with a plain GET (no bearer header) — adding the auth header can fail them.
