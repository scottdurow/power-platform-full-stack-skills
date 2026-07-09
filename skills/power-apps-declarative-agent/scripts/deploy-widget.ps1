<#
.SYNOPSIS
  Deploy a Power Apps Custom MCP App widget HTML to Dataverse via PATCH.

.DESCRIPTION
  Updates the `mcpresourcecontent.text` Memo column with the contents of a local
  widget HTML file. This is the canonical "fast iteration" path for widget-only
  changes — NO PA Studio Save & Publish, NO agent ZIP re-export, NO Teams Admin
  Center round-trip required. After the PATCH, start a NEW chat conversation in
  M365 Copilot to bust the iframe cache (see Phase 5).

  Token acquisition follows the `dataverse-prerequisites` skill convention:
  - Environment URL is read from `pac org who` (override with -EnvUrl)
  - Bearer token is acquired via `az account get-access-token`

  The mcpresourcecontent row can be addressed two ways:
  - -ContentId <guid>   (direct, fast, recommended for repeat deploys)
  - -ToolName  <name>   (resolves mcpserver -> mcptool -> mcpresource ->
                         mcpresourcecontent; first-time discovery)

  Cross-PowerShell-version safe (works in PS 5.1 and PS 7+):
  - Reads the file as true UTF-8 (Get-Content -Raw misdecodes BOM-less files
    as Windows-1252 in PS 5.1)
  - Uses ConvertTo-Json for bodies under ~80KB, falls back to
    System.Web.Script.Serialization.JavaScriptSerializer for larger bodies
    (ConvertTo-Json silently truncates / wraps long strings)
  - Sends the body as UTF-8 bytes with explicit charset

.PARAMETER WidgetFile
  Path to the local widget tool.html file.

.PARAMETER ContentId
  GUID of the `mcpresourcecontent` row to PATCH. Mutually exclusive with
  -ToolName. Use this once you've discovered the ID; it's the fast path.

.PARAMETER ToolName
  Logical name of the MCP tool (e.g. `issue_triage`). The script will look up
  the matching `mcpresourcecontent` row via mcptool -> mcpresource. Requires
  -McpAppName when more than one MCP App in the env exposes the same tool name.

.PARAMETER McpAppName
  Display name (or unique name) of the parent MCP server. Required when
  -ToolName is ambiguous across multiple MCP Apps.

.PARAMETER EnvUrl
  Dataverse environment URL (e.g. `https://orgXXXX.crm.dynamics.com`). If
  omitted, the script reads it from `pac org who`.

.PARAMETER VerifyMarker
  Optional string that should appear in the deployed HTML. If supplied, the
  script GETs the row after PATCH and asserts the marker is present. Useful
  for confirming the deployment surfaced your latest changes (e.g. a version
  comment like `widget-v23`).

.EXAMPLE
  # Fast path — content ID known
  .\deploy-widget.ps1 `
    -WidgetFile .\customtools\issue_triage\tool.html `
    -ContentId  4805c935-cf53-f111-a824-00224805f249

.EXAMPLE
  # First-time discovery — let the script resolve the ID
  .\deploy-widget.ps1 `
    -WidgetFile .\customtools\issue_triage\tool.html `
    -ToolName   issue_triage `
    -McpAppName "Zava Construction MCP"

.EXAMPLE
  # With explicit env URL and a version-marker assertion
  .\deploy-widget.ps1 `
    -WidgetFile .\customtools\issue_triage\tool.html `
    -ContentId  4805c935-cf53-f111-a824-00224805f249 `
    -EnvUrl     https://orga786c9e6.crm.dynamics.com `
    -VerifyMarker widget-v23-darkmode-fix

.NOTES
  Prerequisite skill: `dataverse-prerequisites` (PAC CLI auth + az CLI login).
  Run `pac org who` and `az account show` first to confirm both CLIs point at
  the right tenant/environment.

  After PATCH, M365 Copilot will keep serving the cached widget HTML in the
  current conversation. The ONLY reliable cache-bust is a NEW chat conversation
  that re-invokes the tool — see resources/phase-5-test.md.
#>

[CmdletBinding(DefaultParameterSetName = 'ByContentId')]
param(
  [Parameter(Mandatory)]
  [string]$WidgetFile,

  [Parameter(Mandatory, ParameterSetName = 'ByContentId')]
  [guid]$ContentId,

  [Parameter(Mandatory, ParameterSetName = 'ByToolName')]
  [string]$ToolName,

  [Parameter(ParameterSetName = 'ByToolName')]
  [string]$McpAppName,

  [string]$EnvUrl,

  [string]$VerifyMarker
)

$ErrorActionPreference = 'Stop'

# -- 1. Resolve env URL (pac org who) ----------------------------------------
if (-not $EnvUrl) {
  Write-Host "Resolving environment URL from 'pac org who'..." -ForegroundColor DarkGray
  $pacOut = (pac org who) 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw "pac org who failed. Run 'pac auth create --deviceCode' first.`n$pacOut"
  }
  $line = $pacOut | Where-Object { $_ -match 'Org URL\s*:' } | Select-Object -First 1
  if (-not $line) { throw "Could not parse Org URL from pac org who output:`n$pacOut" }
  $EnvUrl = ($line -split ':\s*', 2)[1].Trim()
}
$EnvUrl = $EnvUrl.TrimEnd('/')
Write-Host "Environment: $EnvUrl" -ForegroundColor Cyan

# -- 2. Get token (az CLI) ----------------------------------------------------
Write-Host "Acquiring Dataverse access token..." -ForegroundColor DarkGray
$token = (az account get-access-token --resource $EnvUrl --query accessToken -o tsv) 2>&1
if ($LASTEXITCODE -ne 0 -or -not $token) {
  throw "az account get-access-token failed. Run 'az login' first.`n$token"
}
$token = $token.Trim()

$headers = @{
  Authorization      = "Bearer $token"
  Accept             = 'application/json'
  'OData-MaxVersion' = '4.0'
  'OData-Version'    = '4.0'
}

# -- 3. Resolve ContentId from ToolName if needed -----------------------------
if ($PSCmdlet.ParameterSetName -eq 'ByToolName') {
  Write-Host "Resolving mcpresourcecontent row for tool '$ToolName'..." -ForegroundColor DarkGray
  $toolFilter = "name eq '$ToolName'"
  if ($McpAppName) {
    # Look up the server first to scope the tool query
    $srvUri = "$EnvUrl/api/data/v9.2/mcpservers?`$select=mcpserverid,name&`$filter=name eq '$McpAppName'"
    $srvResp = Invoke-RestMethod -Uri $srvUri -Headers $headers
    if (-not $srvResp.value -or $srvResp.value.Count -eq 0) {
      throw "No mcpserver found with name '$McpAppName' in $EnvUrl."
    }
    $serverId = $srvResp.value[0].mcpserverid
    $toolFilter = "$toolFilter and _mcpserverid_value eq $serverId"
  }
  $toolUri = "$EnvUrl/api/data/v9.2/mcptools?`$select=mcptoolid,name,_mcpserverid_value&`$filter=$toolFilter"
  $toolResp = Invoke-RestMethod -Uri $toolUri -Headers $headers
  if (-not $toolResp.value -or $toolResp.value.Count -eq 0) {
    throw "No mcptool found with name '$ToolName'. Confirm the tool exists and is published."
  }
  if ($toolResp.value.Count -gt 1) {
    throw "Multiple mcptools named '$ToolName' found across MCP Apps. Pass -McpAppName to disambiguate."
  }
  $tool = $toolResp.value[0]
  Write-Host "  mcptool: $($tool.mcptoolid)" -ForegroundColor DarkGray

  # mcpresource is FK'd to mcpserver, not directly to mcptool — find resources for the same server
  # and pick the one whose name matches the tool name (convention: resource name == tool name).
  $resUri = "$EnvUrl/api/data/v9.2/mcpresources?`$select=mcpresourceid,name&`$filter=_mcpserverid_value eq $($tool._mcpserverid_value) and name eq '$ToolName'"
  $resResp = Invoke-RestMethod -Uri $resUri -Headers $headers
  if (-not $resResp.value -or $resResp.value.Count -eq 0) {
    throw "No mcpresource found for tool '$ToolName' on server $($tool._mcpserverid_value). The widget may not be wired up yet — open the tool's Modify dialog in PA Studio and attach a UI resource."
  }
  $resourceId = $resResp.value[0].mcpresourceid
  Write-Host "  mcpresource: $resourceId" -ForegroundColor DarkGray

  $rcUri = "$EnvUrl/api/data/v9.2/mcpresourcecontents?`$select=mcpresourcecontentid&`$filter=_mcpresourceid_value eq $resourceId"
  $rcResp = Invoke-RestMethod -Uri $rcUri -Headers $headers
  if (-not $rcResp.value -or $rcResp.value.Count -eq 0) {
    throw "No mcpresourcecontent row found for mcpresource $resourceId."
  }
  $ContentId = [guid]$rcResp.value[0].mcpresourcecontentid
  Write-Host "  mcpresourcecontent: $ContentId" -ForegroundColor Cyan
}

# -- 4. Read widget HTML as true UTF-8 ----------------------------------------
if (-not (Test-Path $WidgetFile)) {
  throw "Widget file not found: $WidgetFile"
}
$resolvedFile = (Resolve-Path $WidgetFile).Path
$html = [System.IO.File]::ReadAllText($resolvedFile, [System.Text.Encoding]::UTF8)
Write-Host "Widget file: $resolvedFile" -ForegroundColor DarkGray
Write-Host "Widget length: $($html.Length) chars" -ForegroundColor DarkGray

# -- 5. Serialize body (size-aware: ConvertTo-Json safe up to ~80KB) ----------
$jsonThreshold = 80000
if ($html.Length -lt $jsonThreshold) {
  $body = "{`"text`":" + ($html | ConvertTo-Json -Compress) + "}"
} else {
  # Large body — ConvertTo-Json wraps strings >~80KB as {"value":"..."} and may
  # truncate. Use the JavaScriptSerializer instead.
  Write-Host "Body > $jsonThreshold chars — using JavaScriptSerializer." -ForegroundColor Yellow
  Add-Type -AssemblyName System.Web.Extensions
  $jss = New-Object System.Web.Script.Serialization.JavaScriptSerializer
  $jss.MaxJsonLength = [int]::MaxValue
  $dict = New-Object 'System.Collections.Generic.Dictionary[string,string]'
  $dict.Add('text', $html)
  $body = $jss.Serialize($dict)
}
$bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($body)

# -- 6. PATCH -----------------------------------------------------------------
$patchHeaders = @{
  Authorization      = "Bearer $token"
  Accept             = 'application/json'
  'If-Match'         = '*'
  'OData-MaxVersion' = '4.0'
  'OData-Version'    = '4.0'
}

$patchUri = "$EnvUrl/api/data/v9.2/mcpresourcecontents($ContentId)"
Write-Host "PATCH $patchUri" -ForegroundColor Cyan
Write-Host "  payload: $($bodyBytes.Length) bytes" -ForegroundColor DarkGray
$resp = Invoke-WebRequest -UseBasicParsing -Uri $patchUri `
  -Method Patch -Headers $patchHeaders -Body $bodyBytes `
  -ContentType 'application/json; charset=utf-8'
Write-Host "  status: $($resp.StatusCode)" -ForegroundColor Green

# -- 7. Verify round-trip -----------------------------------------------------
$getResp = Invoke-WebRequest -UseBasicParsing `
  -Uri "$patchUri`?`$select=text" -Headers $headers
$round = [System.Text.Encoding]::UTF8.GetString($getResp.RawContentStream.ToArray()) | ConvertFrom-Json
Write-Host "Server text length: $($round.text.Length) chars (local: $($html.Length))" -ForegroundColor Cyan

if ($round.text.Length -ne $html.Length) {
  Write-Warning "Length mismatch — server saved $($round.text.Length) chars, local was $($html.Length). Possible truncation."
}

if ($VerifyMarker) {
  if ($round.text.Contains($VerifyMarker)) {
    Write-Host "Marker '$VerifyMarker' present in deployed HTML." -ForegroundColor Green
  } else {
    Write-Warning "Marker '$VerifyMarker' NOT found in deployed HTML — check that you saved the file before deploying (files.autoSave off?)."
  }
}

Write-Host ""
Write-Host "Done. Start a NEW chat conversation in M365 Copilot to see the change." -ForegroundColor Cyan
Write-Host "(Page reload / closing & reopening the widget will NOT bust the iframe cache.)" -ForegroundColor DarkGray
