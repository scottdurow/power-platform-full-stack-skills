<#
.SYNOPSIS
  Lists recent runs of the configured (or specified) flow, newest first, with
  status and timing. Use it to find a run id — especially in-progress ones.

.PARAMETER Top
  How many runs to list. Default 20.

.PARAMETER RunningOnly
  Only show runs that are still in progress (status = Running).

.PARAMETER EnvId
  Override the environment id from config.json.

.PARAMETER FlowId
  Override the flow id from config.json.

.PARAMETER Url
  Pull env/flow ids from a pasted portal URL instead of config.json.

.EXAMPLE
  ./Get-WorkflowRuns.ps1
  ./Get-WorkflowRuns.ps1 -Top 50
  ./Get-WorkflowRuns.ps1 -RunningOnly
#>
param(
  [int]$Top = 20,
  [switch]$RunningOnly,
  [string]$EnvId,
  [string]$FlowId,
  [string]$Url
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '_WdvCommon.ps1')

$t    = Resolve-WdvTarget -EnvId $EnvId -FlowId $FlowId -Url $Url
$h    = Get-WdvHeaders
$base = Get-WdvFlowBase -EnvId $t.EnvId -FlowId $t.FlowId

$listUrl = "$base/runs?api-version=$script:WdvApiVersion&`$top=$Top"
$runs    = (Invoke-RestMethod -Headers $h -Uri $listUrl).value
if (-not $runs) { Write-Host "No runs found." -ForegroundColor Yellow; return }

$rows = foreach ($r in $runs) {
  $p = $r.properties
  if ($RunningOnly -and $p.status -ne 'Running') { continue }
  $start = $p.startTime
  $end   = $p.endTime
  $dur   = '—'
  if ($start) {
    $endT = if ($end) { [datetime]$end } else { Get-Date }
    $span = $endT - [datetime]$start
    $dur  = if ($span.TotalSeconds -lt 60) { "{0:N0}s" -f $span.TotalSeconds }
            elseif ($span.TotalMinutes -lt 60) { "{0:N0}m {1:N0}s" -f [math]::Floor($span.TotalMinutes), ($span.Seconds) }
            else { "{0:N0}h {1:N0}m" -f [math]::Floor($span.TotalHours), $span.Minutes }
  }
  [pscustomobject]@{
    Status  = $p.status
    Started = if ($start) { ([datetime]$start).ToString('yyyy-MM-dd HH:mm:ss') } else { '' }
    Duration = $dur
    RunId   = $r.name
  }
}

if (-not $rows) { Write-Host "No matching runs." -ForegroundColor Yellow; return }

$rows | Format-Table -AutoSize | Out-String -Width 200 | Write-Host

$running = @($rows | Where-Object { $_.Status -eq 'Running' })
if ($running.Count -gt 0) {
  Write-Host ("{0} run(s) still in progress." -f $running.Count) -ForegroundColor Cyan
  Write-Host ("  Watch one live:  pwsh ./Fetch-WorkflowRun.ps1 -RunId {0} -Watch" -f $running[0].RunId) -ForegroundColor Yellow
}
Write-Host "Download a run:    pwsh ./Fetch-WorkflowRun.ps1 -RunId <id>" -ForegroundColor Yellow
Write-Host "Download latest:   pwsh ./Fetch-WorkflowRun.ps1 -Latest" -ForegroundColor Yellow
