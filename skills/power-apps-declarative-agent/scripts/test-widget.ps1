<#
.SYNOPSIS
    Launch the MCP widget test harness for one or more widgets.

.DESCRIPTION
    Serves a widgets directory via Node's http-server (fetched on demand by
    npx — no global install required) and opens the bundled test-harness.html
    in a browser. The test-harness lives alongside this script (in the skill's
    `scripts/` folder) and is staged into the widgets directory at launch so
    the iframe can load `<widget>/tool.html` as a sibling path.

    Each widget folder under -WidgetsDir is expected to contain a `tool.html`
    file. Optional sample payloads can be placed under
    `<widget>/test-data/index.json` (see test-harness.html for the contract).

.PARAMETER WidgetsDir
    Directory containing widget subfolders. Defaults to the project's
    `customtools/` directory, computed as `../../../../customtools` relative
    to this script.

.PARAMETER Widget
    Name of a specific widget to launch (skips the interactive menu).

.PARAMETER Port
    HTTP port to serve on. Defaults to 8765.

.EXAMPLE
    .\test-widget.ps1
    # Interactive menu, serves the default customtools/ folder.

.EXAMPLE
    .\test-widget.ps1 -Widget issue_triage
    # Skip menu and launch a specific widget.

.EXAMPLE
    .\test-widget.ps1 -WidgetsDir C:\my-other-project\customtools -Port 9000
    # Use a different widgets directory and port.

.NOTES
    A `test-harness.html` file is staged (copied) into -WidgetsDir at launch.
    Treat that copy as a generated artifact — edit the canonical source in
    this script's folder instead.
#>

[CmdletBinding()]
param(
    [string]$WidgetsDir = (Join-Path $PSScriptRoot "..\..\..\..\customtools"),
    [string]$Widget,
    [int]$Port = 8765
)

$ErrorActionPreference = "Stop"

# Resolve paths
$harnessSource = Join-Path $PSScriptRoot "test-harness.html"

if (-not (Test-Path $harnessSource)) {
    Write-Host "Cannot find test-harness.html alongside this script: $harnessSource" -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $WidgetsDir)) {
    Write-Host "Widgets directory does not exist: $WidgetsDir" -ForegroundColor Red
    exit 1
}

$WidgetsDir    = (Resolve-Path -Path $WidgetsDir).Path
$harnessTarget = Join-Path $WidgetsDir "test-harness.html"

# Stage the harness into the widgets dir (siblings of tool.html for iframe paths).
Copy-Item -Path $harnessSource -Destination $harnessTarget -Force
Write-Host "Staged test-harness.html -> $harnessTarget" -ForegroundColor DarkGray
Write-Host "(generated artifact; edit the source in $PSScriptRoot)" -ForegroundColor DarkGray

# Discover widgets
$widgets = Get-ChildItem -Path $WidgetsDir -Directory |
    Where-Object { Test-Path (Join-Path $_.FullName 'tool.html') } |
    Select-Object -ExpandProperty Name |
    Sort-Object

if ($widgets.Count -eq 0) {
    Write-Host "No widgets found in $WidgetsDir (no folders with tool.html)." -ForegroundColor Red
    exit 1
}

# Resolve target widget
if ($Widget) {
    if ($widgets -notcontains $Widget) {
        Write-Host "Widget '$Widget' not found in $WidgetsDir." -ForegroundColor Red
        Write-Host "Available: $($widgets -join ', ')" -ForegroundColor Yellow
        exit 1
    }
    $selectedWidget = $Widget
} else {
    Write-Host ""
    Write-Host "Available widgets in $WidgetsDir" -ForegroundColor Cyan
    for ($i = 0; $i -lt $widgets.Count; $i++) {
        Write-Host "  [$($i + 1)] $($widgets[$i])" -ForegroundColor White
    }
    Write-Host ""
    $choice = Read-Host "Select widget (1-$($widgets.Count))"
    $index  = [int]$choice - 1
    if ($index -lt 0 -or $index -ge $widgets.Count) {
        Write-Host "Invalid selection." -ForegroundColor Red
        exit 1
    }
    $selectedWidget = $widgets[$index]
}

$url = "http://localhost:$Port/test-harness.html?widget=$selectedWidget"

# Sanity-check Node/npx (http-server is fetched on demand by npx; no global install).
if (-not (Get-Command node -ErrorAction SilentlyContinue) -or -not (Get-Command npx -ErrorAction SilentlyContinue)) {
    Write-Host "node and npx are required (https://nodejs.org). Not found on PATH." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Starting $selectedWidget on port $Port ..." -ForegroundColor Cyan
Write-Host "Serving: $WidgetsDir" -ForegroundColor DarkGray
Write-Host "URL:     $url" -ForegroundColor Yellow

# Open the browser only AFTER the server is actually listening. Spawned as a
# background job so we can run the server in the foreground (Ctrl+C clean shutdown).
# Without this, Start-Process races npx's first-run download of http-server and the
# browser tab hits ERR_CONNECTION_REFUSED before the port binds.
$watcher = Start-Job -ScriptBlock {
    param($u, $port)
    for ($i = 0; $i -lt 120; $i++) {  # ~60s max (covers first-run npx download)
        try {
            $r = Invoke-WebRequest -Uri "http://127.0.0.1:$port/test-harness.html" `
                -UseBasicParsing -TimeoutSec 1 -ErrorAction Stop
            if ($r.StatusCode -eq 200) {
                Start-Process $u
                return "opened"
            }
        } catch { Start-Sleep -Milliseconds 500 }
    }
    return "timeout"
} -ArgumentList $url, $Port

try {
    # -c-1: disable caching (so widget edits show on reload)
    # --cors: permissive headers for in-iframe fetch() calls
    npx --yes http-server@latest $WidgetsDir -p $Port -c-1 --cors
}
finally {
    if ($watcher) {
        if ($watcher.State -eq 'Running') { Stop-Job -Job $watcher -ErrorAction SilentlyContinue }
        Remove-Job -Job $watcher -Force -ErrorAction SilentlyContinue
    }
}
