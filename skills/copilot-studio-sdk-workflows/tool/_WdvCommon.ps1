<#
  _WdvCommon.ps1 — shared helpers for the Workflow Debug Visualizer.
  Dot-sourced by Connect-Workflow.ps1, Get-WorkflowRuns.ps1 and Fetch-WorkflowRun.ps1.
  No standalone behaviour — just functions.
#>

$script:WdvFlowApi    = 'https://api.flow.microsoft.com'
$script:WdvApiVersion = '2016-11-01'
$script:WdvRoot       = $PSScriptRoot
$script:WdvConfigPath = Join-Path $script:WdvRoot 'config.json'
$script:WdvTracesDir  = Join-Path $script:WdvRoot 'traces'

# --- Authentication -------------------------------------------------------
function Get-WdvToken {
  <# Returns a bearer token for the Power Automate (Flow) service.
     Ensures the user is signed in with Azure CLI first. #>
  $az = Get-Command az -ErrorAction SilentlyContinue
  if (-not $az) {
    throw "Azure CLI ('az') is not installed or not on PATH. Install it from https://aka.ms/azure-cli then run 'az login'."
  }
  $tok = az account get-access-token --resource "https://service.flow.microsoft.com/" --query accessToken -o tsv 2>$null
  if (-not $tok) {
    Write-Host "Not signed in. Launching 'az login'..." -ForegroundColor Yellow
    az login 1>$null
    $tok = az account get-access-token --resource "https://service.flow.microsoft.com/" --query accessToken -o tsv 2>$null
  }
  if (-not $tok) { throw "Could not acquire a Power Automate token. Run 'az login' and try again." }
  return $tok
}

function Get-WdvHeaders {
  param([string]$Token)
  if (-not $Token) { $Token = Get-WdvToken }
  return @{ Authorization = "Bearer $Token" }
}

# --- Config ---------------------------------------------------------------
function Read-WdvConfig {
  if (Test-Path $script:WdvConfigPath) {
    try { return Get-Content $script:WdvConfigPath -Raw | ConvertFrom-Json } catch { return $null }
  }
  return $null
}

function Write-WdvConfig {
  param([Parameter(Mandatory)] $Config)
  $Config | ConvertTo-Json -Depth 6 | Set-Content -Path $script:WdvConfigPath -Encoding UTF8
  Write-Host "Saved $script:WdvConfigPath" -ForegroundColor DarkGray
}

# --- URL parsing ----------------------------------------------------------
function ConvertFrom-WdvUrl {
  <# Parses a Power Automate portal URL into env / flow / run ids.
     Accepts make.powerautomate.com and *.flow.microsoft.com run/flow/details URLs. #>
  param([Parameter(Mandatory)][string]$Url)
  $envId  = $null; $flowId = $null; $runId = $null
  if ($Url -match 'environments/([^/?&#]+)') { $envId  = $Matches[1] }
  if ($Url -match 'flows/([^/?&#]+)')        { $flowId = $Matches[1] }
  if ($Url -match 'runs/([^/?&#]+)')         { $runId  = $Matches[1] }
  return [pscustomobject]@{ EnvId = $envId; FlowId = $flowId; RunId = $runId }
}

# --- Target resolution ----------------------------------------------------
function Resolve-WdvTarget {
  <# Decides which env + flow to act on: explicit params > -Url > config.json. #>
  param([string]$EnvId, [string]$FlowId, [string]$Url)
  $runId = $null
  if ($Url) {
    $p = ConvertFrom-WdvUrl -Url $Url
    if (-not $EnvId)  { $EnvId  = $p.EnvId }
    if (-not $FlowId) { $FlowId = $p.FlowId }
    $runId = $p.RunId
  }
  if (-not $EnvId -or -not $FlowId) {
    $cfg = Read-WdvConfig
    if ($cfg) {
      if (-not $EnvId)  { $EnvId  = $cfg.envId }
      if (-not $FlowId) { $FlowId = $cfg.flowId }
    }
  }
  if (-not $EnvId -or -not $FlowId) {
    throw "No environment/flow set. Run Connect-Workflow.ps1 first, or pass -EnvId/-FlowId, or pass -Url <portal run URL>."
  }
  return [pscustomobject]@{ EnvId = $EnvId; FlowId = $FlowId; RunId = $runId }
}

function Get-WdvFlowBase {
  param([Parameter(Mandatory)][string]$EnvId, [Parameter(Mandatory)][string]$FlowId)
  return "$script:WdvFlowApi/providers/Microsoft.ProcessSimple/environments/$EnvId/flows/$FlowId"
}

# --- IO helper ------------------------------------------------------------
function Save-WdvJson {
  param([Parameter(Mandatory)] $Object, [Parameter(Mandatory)][string]$Path)
  $dir = Split-Path -Parent $Path
  if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $Object | ConvertTo-Json -Depth 64 | Set-Content -Path $Path -Encoding UTF8
}

# --- Flow-definition walkers ---------------------------------------------
function Get-WdvAgentActions {
  <# Returns the action names in a flow definition that are AI-agent nodes.
     An agent node is an OpenApiConnection whose host.apiId references
     'agentnode', or whose metadata.nodeId starts with 'agent-'. #>
  param([Parameter(Mandatory)] $Actions)
  $found = New-Object System.Collections.ArrayList
  function _walk($acts) {
    if (-not $acts) { return }
    foreach ($name in $acts.PSObject.Properties.Name) {
      $a = $acts.$name
      $isAgent = $false
      if ($a.inputs -and $a.inputs.host -and $a.inputs.host.apiId -and ($a.inputs.host.apiId -match 'agentnode')) { $isAgent = $true }
      if (-not $isAgent -and $a.metadata -and $a.metadata.nodeId -and ($a.metadata.nodeId -match '^agent-')) { $isAgent = $true }
      if ($isAgent) { [void]$found.Add($name) }
      if ($a.actions)                   { _walk $a.actions }
      if ($a.else -and $a.else.actions) { _walk $a.else.actions }
      if ($a.cases) {
        foreach ($cn in $a.cases.PSObject.Properties.Name) {
          if ($a.cases.$cn.actions) { _walk $a.cases.$cn.actions }
        }
      }
      if ($a.default -and $a.default.actions) { _walk $a.default.actions }
    }
  }
  _walk $Actions
  return $found
}

function Get-WdvAgentScore {
  <# Ranks an agent step's status so the "most interesting" one can be the
     default the viewer opens: failures > in-progress > succeeded > skipped. #>
  param([string]$Status)
  switch (($Status + '').ToLower()) {
    'failed'    { 4 }
    'faulted'   { 4 }
    'timedout'  { 4 }
    'running'   { 3 }
    'succeeded' { 2 }
    default     { 1 }   # skipped / cancelled / unknown
  }
}

function Get-WdvLoopAncestors {
  <# Returns a hashtable: actionName -> $true if the action lives inside a Foreach/Until. #>
  param([Parameter(Mandatory)] $Actions)
  $map = @{}
  function _walk($acts, $insideLoop) {
    if (-not $acts) { return }
    foreach ($name in $acts.PSObject.Properties.Name) {
      $a = $acts.$name
      if ($insideLoop) { $map[$name] = $true }
      $childInside = $insideLoop -or ($a.type -in @('Foreach','Until'))
      if ($a.actions)                   { _walk $a.actions      $childInside }
      if ($a.else -and $a.else.actions) { _walk $a.else.actions $childInside }
      if ($a.cases) {
        foreach ($cn in $a.cases.PSObject.Properties.Name) {
          if ($a.cases.$cn.actions) { _walk $a.cases.$cn.actions $childInside }
        }
      }
      if ($a.default -and $a.default.actions) { _walk $a.default.actions $childInside }
    }
  }
  _walk $Actions $false
  return $map
}
