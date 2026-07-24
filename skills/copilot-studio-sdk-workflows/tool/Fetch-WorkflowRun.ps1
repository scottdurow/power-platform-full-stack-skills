<#
.SYNOPSIS
  Downloads everything about a cloud-flow run so the viewer can show it:
  the full action graph (every step, branch and loop iteration) AND the
  thought / tool-call timeline of every AI-agent step in the run.

.DESCRIPTION
  Works for finished runs and runs that are still in progress. Re-run it (or
  use -Watch) to refresh an in-progress run — completed steps and agents fill
  in as they finish.

  Saves under traces/<runId>/:
    run.json                         the run summary
    meta.json                        quick summary the viewer index reads
    flow/actions.json                every action with status + timing
    flow/meta.json                   loop ancestry + per-action iteration counts
    flow/actions/<name>.inputs.json  per-action inputs/outputs (lazy-loaded)
    flow/actions/<name>.outputs.json
    agents/index.json                list of agent steps + their status
    agents/<name>.action.json        each agent step (runtime entry)
    agents/<name>.inputs.json        the prompt the agent received
    agents/<name>.outputs.json       the agent's activity log (thoughts/tools)

  Agent steps are detected automatically (any node backed by the agent
  connector), so this works for ANY flow — not just one specific agent.

.PARAMETER RunId
  A specific run id. Required unless -Latest / -Last is used, or a run id is
  present in -Url.

.PARAMETER Latest
  Fetch the most recent run.

.PARAMETER Last
  Fetch the last N runs.

.PARAMETER Watch
  Keep refreshing the run every -Interval seconds until it reaches a terminal
  state. Only valid with a single run (-RunId, -Latest, or a run URL).

.PARAMETER Interval
  Seconds between refreshes in -Watch mode. Default 15.

.PARAMETER EnvId
  Override the environment id from config.json.

.PARAMETER FlowId
  Override the flow id from config.json.

.PARAMETER Url
  A portal run URL — env, flow and run ids are parsed from it.

.EXAMPLE
  ./Fetch-WorkflowRun.ps1 -Latest
  ./Fetch-WorkflowRun.ps1 -RunId 0858420310029...CU28
  ./Fetch-WorkflowRun.ps1 -RunId 0858420310029...CU28 -Watch
  ./Fetch-WorkflowRun.ps1 -Url "https://make.powerautomate.com/environments/<env>/flows/<flow>/runs/<run>" -Watch
  ./Fetch-WorkflowRun.ps1 -Last 5
#>
param(
  [string]$RunId = '',
  [switch]$Latest,
  [int]$Last = 0,
  [switch]$Watch,
  [int]$Interval = 15,
  [string]$EnvId,
  [string]$FlowId,
  [string]$Url
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '_WdvCommon.ps1')

$t = Resolve-WdvTarget -EnvId $EnvId -FlowId $FlowId -Url $Url
$EnvId  = $t.EnvId
$FlowId = $t.FlowId
if (-not $RunId -and $t.RunId) { $RunId = $t.RunId }

New-Item -ItemType Directory -Force -Path $script:WdvTracesDir | Out-Null

Write-Host "Acquiring Power Automate token..." -ForegroundColor Cyan
$token = Get-WdvToken
$h     = Get-WdvHeaders -Token $token
$base  = Get-WdvFlowBase -EnvId $EnvId -FlowId $FlowId

$terminalStates = @('Succeeded','Failed','Cancelled','Aborted','Skipped','TimedOut','Faulted')

# --- Refresh the static flow definition (once per fetch) ------------------
function Update-FlowDefinition {
  $defUrl = "$base`?api-version=$script:WdvApiVersion&`$expand=properties.definition"
  $flow   = Invoke-RestMethod -Headers $h -Uri $defUrl
  Save-WdvJson @{
    flowId      = $FlowId
    envId       = $EnvId
    displayName = $flow.properties.displayName
    definition  = $flow.properties.definition
    fetchedAt   = (Get-Date).ToString('o')
  } (Join-Path $script:WdvTracesDir 'flow-definition.json')
  return $flow.properties.definition
}

Write-Host "Refreshing flow definition..." -ForegroundColor Cyan
$definition    = Update-FlowDefinition
$loopAncestors = Get-WdvLoopAncestors -Actions $definition.actions
$agentNames    = @(Get-WdvAgentActions -Actions $definition.actions)
Write-Host ("  {0} agent step(s): {1}" -f $agentNames.Count, (($agentNames -join ', ') -replace '^$','(none)')) -ForegroundColor DarkGray

# --- Resolve which run(s) to fetch ----------------------------------------
function Resolve-RunIds {
  if ($RunId) { return @($RunId) }
  if ($Last -gt 0) {
    $r = (Invoke-RestMethod -Headers $h -Uri "$base/runs?api-version=$script:WdvApiVersion&`$top=$Last").value
    return @($r | ForEach-Object { $_.name })
  }
  if ($Latest) {
    $r = (Invoke-RestMethod -Headers $h -Uri "$base/runs?api-version=$script:WdvApiVersion&`$top=1").value
    return @($r | ForEach-Object { $_.name })
  }
  throw "Specify -RunId <id>, -Latest, -Last <N>, or a -Url that contains a run id."
}

# --- Fetch a single run (returns its status) ------------------------------
function Fetch-OneRun {
  param([string]$id)

  $runDir     = Join-Path $script:WdvTracesDir $id
  $flowDir    = Join-Path $runDir 'flow'
  $actionsDir = Join-Path $flowDir 'actions'
  $agentsDir  = Join-Path $runDir 'agents'
  New-Item -ItemType Directory -Force -Path $actionsDir | Out-Null
  New-Item -ItemType Directory -Force -Path $agentsDir  | Out-Null

  # Run summary
  $run = Invoke-RestMethod -Headers $h -Uri "$base/runs/$id`?api-version=$script:WdvApiVersion"
  Save-WdvJson $run (Join-Path $runDir 'run.json')

  # Flat list of every action (paged)
  $allActions = New-Object System.Collections.ArrayList
  $next = "$base/runs/$id/actions?api-version=$script:WdvApiVersion"
  while ($next) {
    $page = Invoke-RestMethod -Headers $h -Uri $next
    foreach ($a in $page.value) { [void]$allActions.Add($a) }
    $next = $page.nextLink
  }
  $actionMap = @{}
  foreach ($a in $allActions) { $actionMap[$a.name] = $a }

  Save-WdvJson @{
    runId       = $id
    flowId      = $FlowId
    envId       = $EnvId
    fetchedAt   = (Get-Date).ToString('o')
    actionCount = $allActions.Count
    actions     = $allActions
  } (Join-Path $flowDir 'actions.json')

  # Per-action inputs/outputs + loop repetitions
  $repCounts = @{}
  foreach ($a in $allActions) {
    $name = $a.name
    $p    = $a.properties
    $dest = Join-Path $actionsDir $name

    if ($p.inputsLink.uri)  { try { Save-WdvJson (Invoke-RestMethod -Uri $p.inputsLink.uri)  "$dest.inputs.json"  } catch { } }
    if ($p.outputsLink.uri) { try { Save-WdvJson (Invoke-RestMethod -Uri $p.outputsLink.uri) "$dest.outputs.json" } catch { } }

    if ($loopAncestors.ContainsKey($name)) {
      $reps = @()
      try { $reps = (Invoke-RestMethod -Headers $h -Uri "$base/runs/$id/actions/$name/repetitions?api-version=$script:WdvApiVersion").value } catch { }
      if ($reps -and $reps.Count -gt 0) {
        $repCounts[$name] = $reps.Count
        Save-WdvJson @{ name = $name; repetitions = $reps } "$dest.repetitions.json"
        foreach ($r in $reps) {
          $rp = $r.properties
          if ($rp.inputsLink.uri)  { try { Save-WdvJson (Invoke-RestMethod -Uri $rp.inputsLink.uri)  "$dest.iter_$($r.name).inputs.json"  } catch { } }
          if ($rp.outputsLink.uri) { try { Save-WdvJson (Invoke-RestMethod -Uri $rp.outputsLink.uri) "$dest.iter_$($r.name).outputs.json" } catch { } }
        }
      }
    }
  }

  Save-WdvJson ([pscustomobject]@{
    runId            = $id
    flowId           = $FlowId
    envId            = $EnvId
    runStart         = $run.properties.startTime
    runEnd           = $run.properties.endTime
    runStatus        = $run.properties.status
    actionCount      = $allActions.Count
    repetitionCounts = $repCounts
    fetchedAt        = (Get-Date).ToString('o')
  }) (Join-Path $flowDir 'meta.json')

  # --- Agent steps ---------------------------------------------------------
  $agentIndex = New-Object System.Collections.ArrayList
  $primary = $null
  foreach ($name in $agentNames) {
    $entry = $actionMap[$name]
    if (-not $entry) { continue }   # this agent didn't run in this trace
    $p = $entry.properties
    Save-WdvJson $entry (Join-Path $agentsDir "$name.action.json")
    if ($p.inputsLink.uri)  { try { Save-WdvJson (Invoke-RestMethod -Uri $p.inputsLink.uri)  (Join-Path $agentsDir "$name.inputs.json")  } catch { } }
    if ($p.outputsLink.uri) { try { Save-WdvJson (Invoke-RestMethod -Uri $p.outputsLink.uri) (Join-Path $agentsDir "$name.outputs.json") } catch { } }

    $info = [pscustomobject]@{
      name       = $name
      status     = $p.status
      statusCode = $p.code
      start      = $p.startTime
      end        = $p.endTime
    }
    [void]$agentIndex.Add($info)
  }
  # Default agent = the most interesting one: failures first, then in-progress,
  # then succeeded, then skipped; newest within each tier.
  foreach ($info in $agentIndex) {
    if (-not $primary) { $primary = $info; continue }
    $cs = Get-WdvAgentScore $info.status
    $ps = Get-WdvAgentScore $primary.status
    if ($cs -gt $ps) { $primary = $info }
    elseif ($cs -eq $ps -and $info.start -and $primary.start -and ([datetime]$info.start -gt [datetime]$primary.start)) { $primary = $info }
  }

  Save-WdvJson @{
    runId   = $id
    agents  = @($agentIndex)
    primary = if ($primary) { $primary.name } else { $null }
  } (Join-Path $agentsDir 'index.json')

  # Legacy single-agent files (so the viewer has a default without extra fetches)
  if ($primary) {
    Copy-Item (Join-Path $agentsDir "$($primary.name).action.json")  (Join-Path $runDir 'action.json')  -Force -ErrorAction SilentlyContinue
    Copy-Item (Join-Path $agentsDir "$($primary.name).inputs.json")  (Join-Path $runDir 'inputs.json')  -Force -ErrorAction SilentlyContinue
    Copy-Item (Join-Path $agentsDir "$($primary.name).outputs.json") (Join-Path $runDir 'outputs.json') -Force -ErrorAction SilentlyContinue
  }

  # Run-level meta the viewer index reads
  $pa = if ($primary) { $actionMap[$primary.name].properties } else { $null }
  Save-WdvJson ([pscustomobject]@{
    runId            = $id
    flowId           = $FlowId
    envId            = $EnvId
    actionName       = if ($primary) { $primary.name } else { '(no agent step)' }
    agentCount       = $agentIndex.Count
    hasFlow          = $true
    runStart         = $run.properties.startTime
    runEnd           = $run.properties.endTime
    runStatus        = $run.properties.status
    actionStart      = if ($pa) { $pa.startTime } else { $run.properties.startTime }
    actionEnd        = if ($pa) { $pa.endTime }   else { $run.properties.endTime }
    actionStatus     = if ($pa) { $pa.status }    else { $run.properties.status }
    actionStatusCode = if ($pa) { $pa.code } else { $null }
    fetchedAt        = (Get-Date).ToString('o')
  }) (Join-Path $runDir 'meta.json')

  $running = @($allActions | Where-Object { $_.properties.status -eq 'Running' }).Count
  $agentBits = ($agentIndex | ForEach-Object { "$($_.name)=$($_.status)" }) -join ', '
  Write-Host ("  Run: {0} | {1} actions ({2} running) | agents: {3}" -f `
    $run.properties.status, $allActions.Count, $running, ($agentBits -replace '^$','none')) -ForegroundColor Green

  return $run.properties.status
}

# --- Rebuild traces/index.json -------------------------------------------
function Update-Index {
  $entries = @()
  Get-ChildItem -Path $script:WdvTracesDir -Directory -ErrorAction SilentlyContinue | ForEach-Object {
    $metaPath = Join-Path $_.FullName 'meta.json'
    if (Test-Path $metaPath) {
      try { $entries += (Get-Content $metaPath -Raw | ConvertFrom-Json) } catch { }
    }
  }
  $entries = $entries | Sort-Object { if ($_.runStart) { [datetime]$_.runStart } else { [datetime]::MinValue } } -Descending
  ($entries | ConvertTo-Json -Depth 8) | Set-Content -Path (Join-Path $script:WdvTracesDir 'index.json') -Encoding UTF8
  return $entries.Count
}

# --- Main -----------------------------------------------------------------
$runIds = Resolve-RunIds

if ($Watch) {
  if ($runIds.Count -ne 1) { throw "-Watch needs exactly one run (-RunId, -Latest, or a run URL)." }
  $id = $runIds[0]
  Write-Host "Watching run $id (refresh every ${Interval}s, Ctrl+C to stop)..." -ForegroundColor Cyan
  while ($true) {
    Write-Host ("[{0}] fetching..." -f (Get-Date).ToString('HH:mm:ss')) -ForegroundColor DarkGray
    $status = Fetch-OneRun -id $id
    [void](Update-Index)
    if ($terminalStates -contains $status) {
      Write-Host "Run reached terminal state: $status" -ForegroundColor Green
      break
    }
    Start-Sleep -Seconds $Interval
  }
} else {
  foreach ($id in $runIds) {
    Write-Host ""
    Write-Host "==> Run $id" -ForegroundColor Cyan
    [void](Fetch-OneRun -id $id)
  }
  $count = Update-Index
  Write-Host ""
  Write-Host "Index updated. Total traces: $count" -ForegroundColor Cyan
}

Write-Host "Open the viewer:  pwsh ./Serve.ps1" -ForegroundColor Yellow
