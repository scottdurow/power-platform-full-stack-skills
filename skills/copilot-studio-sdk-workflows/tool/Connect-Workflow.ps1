<#
.SYNOPSIS
  One-time setup: sign in and choose which environment + cloud flow to debug.
  Writes config.json so the other scripts know what to target.

.DESCRIPTION
  Three ways to use it:

  1. Paste a portal URL (fastest — works for ANY environment):
       ./Connect-Workflow.ps1 -Url "https://make.powerautomate.com/environments/<env>/flows/<flow>/runs/<run>"

  2. Interactive pick (lists your environments, then the flows in the chosen one):
       ./Connect-Workflow.ps1

  3. Explicit ids:
       ./Connect-Workflow.ps1 -EnvId <envId> -FlowId <flowId>

  Sign-in uses Azure CLI. If you are not signed in it runs 'az login' for you.
  To target a different tenant first run:  az login --tenant <tenant-id>

.PARAMETER Url
  A Power Automate portal URL for the flow or a specific run. Env + flow ids
  are parsed out of it.

.PARAMETER EnvId
  Environment id (GUID-like). Skips the environment picker.

.PARAMETER FlowId
  Flow id (GUID). Skips the flow picker.
#>
param(
  [string]$Url,
  [string]$EnvId,
  [string]$FlowId
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '_WdvCommon.ps1')

# --- 1. Sign in -----------------------------------------------------------
Write-Host "Signing in to Power Automate..." -ForegroundColor Cyan
$token = Get-WdvToken
$h     = Get-WdvHeaders -Token $token
$acct  = az account show --query "{user:user.name, tenant:tenantId}" -o json 2>$null | ConvertFrom-Json
if ($acct) { Write-Host "  Signed in as $($acct.user) (tenant $($acct.tenant))" -ForegroundColor DarkGray }

# --- 2. URL shortcut ------------------------------------------------------
if ($Url) {
  $p = ConvertFrom-WdvUrl -Url $Url
  if ($p.EnvId)  { $EnvId  = $p.EnvId }
  if ($p.FlowId) { $FlowId = $p.FlowId }
  if (-not $EnvId -or -not $FlowId) {
    throw "Could not parse an environment id and flow id from that URL. Paste the full run/flow URL from the portal."
  }
}

$envName  = $null
$flowName = $null

# --- 3. Environment picker ------------------------------------------------
if (-not $EnvId) {
  Write-Host "Listing environments..." -ForegroundColor Cyan
  $envUrl = "$script:WdvFlowApi/providers/Microsoft.ProcessSimple/environments?api-version=$script:WdvApiVersion"
  $envs = (Invoke-RestMethod -Headers $h -Uri $envUrl).value
  if (-not $envs -or $envs.Count -eq 0) { throw "No environments found for this account." }
  $i = 0
  $envs | ForEach-Object {
    $i++
    $def = if ($_.properties.isDefault) { ' (default)' } else { '' }
    Write-Host ("  [{0}] {1}{2}" -f $i, $_.properties.displayName, $def)
    Write-Host ("       {0}" -f $_.name) -ForegroundColor DarkGray
  }
  $sel = Read-Host "Pick an environment number"
  $idx = [int]$sel - 1
  if ($idx -lt 0 -or $idx -ge $envs.Count) { throw "Invalid selection." }
  $EnvId   = $envs[$idx].name
  $envName = $envs[$idx].properties.displayName
}

# --- 4. Flow picker -------------------------------------------------------
if (-not $FlowId) {
  Write-Host "Listing flows in environment..." -ForegroundColor Cyan
  $flowsUrl = "$script:WdvFlowApi/providers/Microsoft.ProcessSimple/environments/$EnvId/flows?api-version=$script:WdvApiVersion&`$top=250"
  $flows = @()
  try { $flows = (Invoke-RestMethod -Headers $h -Uri $flowsUrl).value } catch { }
  if (-not $flows -or $flows.Count -eq 0) {
    Write-Warning "No flows were returned for your account in this environment (solution-owned flows may not be listed)."
    $FlowId = Read-Host "Paste the flow id (GUID) from the portal URL"
    if (-not $FlowId) { throw "No flow id provided." }
  } else {
    $flows = $flows | Sort-Object { $_.properties.displayName }
    $i = 0
    $flows | ForEach-Object {
      $i++
      $st = $_.properties.state
      Write-Host ("  [{0}] {1}" -f $i, $_.properties.displayName) -NoNewline
      Write-Host ("  ({0})" -f $st) -ForegroundColor DarkGray
    }
    Write-Host "  [0] (not listed — paste a flow id instead)"
    $sel = Read-Host "Pick a flow number"
    if ($sel -eq '0') {
      $FlowId = Read-Host "Paste the flow id (GUID)"
    } else {
      $idx = [int]$sel - 1
      if ($idx -lt 0 -or $idx -ge $flows.Count) { throw "Invalid selection." }
      $FlowId   = $flows[$idx].name
      $flowName = $flows[$idx].properties.displayName
    }
  }
}

# --- 5. Resolve names if missing, validate access -------------------------
if (-not $flowName) {
  try {
    $base = Get-WdvFlowBase -EnvId $EnvId -FlowId $FlowId
    $flow = Invoke-RestMethod -Headers $h -Uri ("$base`?api-version=$script:WdvApiVersion")
    $flowName = $flow.properties.displayName
  } catch {
    Write-Warning "Could not read the flow with the current account: $($_.Exception.Message)"
  }
}

# --- 6. Save config -------------------------------------------------------
$cfg = [pscustomobject]@{
  envId     = $EnvId
  envName   = $envName
  flowId    = $FlowId
  flowName  = $flowName
  savedAt   = (Get-Date).ToString('o')
}
Write-WdvConfig -Config $cfg

Write-Host ""
Write-Host "Connected." -ForegroundColor Green
Write-Host ("  Environment : {0}" -f ($envName  ?? $EnvId))  -ForegroundColor Green
Write-Host ("  Flow        : {0}" -f ($flowName ?? $FlowId)) -ForegroundColor Green
Write-Host ""
Write-Host "Next:" -ForegroundColor Yellow
Write-Host "  pwsh ./Get-WorkflowRuns.ps1            # see recent runs (running + finished)" -ForegroundColor Yellow
Write-Host "  pwsh ./Fetch-WorkflowRun.ps1 -Latest  # download the most recent run" -ForegroundColor Yellow
Write-Host "  pwsh ./Serve.ps1                      # open the viewer" -ForegroundColor Yellow
