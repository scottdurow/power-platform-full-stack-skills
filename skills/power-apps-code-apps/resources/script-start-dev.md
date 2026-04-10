# Dual-Server Local Development Launcher

PowerShell script to start Code App + Power Pages dev servers concurrently with Dataverse connectivity.

## What It Does

Launches three background jobs:

1. **Code App Vite** — `npx vite --port 3000` for hot-reload UI development
2. **Code App Proxy** — `pac code run` on port 8080 for Power Platform connections
3. **Power Pages Vite** — `npm run dev` on port 5173 with Vite proxy to the live site

Includes:

- Preflight checks (`.env.local` files, CLI availability)
- Automatic `npm install` if `node_modules/` missing
- Port cleanup (kills processes occupying required ports)
- Unified log output with labels
- Clean shutdown on `Ctrl+C`

## Prerequisites

- PAC CLI authenticated (`pac auth create --deviceCode`)
- Azure CLI logged in (`az login`)
- `code-app/.env.local` with `VITE_USE_DATAVERSE=true` and `VITE_DATAVERSE_URL`
- `power-pages/.env.local` with `VITE_SITE_URL`, `VITE_USE_LOCAL_AUTH`, `VITE_DATAVERSE_URL`

## Template Script

Save as `scripts/start-dev.ps1` in the project root:

```powershell
<#
.SYNOPSIS
  Starts Power Pages and Code App in local Dataverse-connected development mode.

.DESCRIPTION
  Launches concurrently:
    - Code App   — npx vite on port 3000 + pac code run connections proxy on port 8080
    - Power Pages — npm run dev with Vite proxy to the live site (port 5173)

  Prerequisites:
    - PAC CLI authenticated (pac auth create)
    - power-pages/.env.local with VITE_SITE_URL, VITE_USE_LOCAL_AUTH, VITE_DATAVERSE_URL

.EXAMPLE
  .\scripts\start-dev.ps1
#>

param(
    [switch]$SkipInstall
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

$powerPagesDir = Join-Path $root "power-pages"
$codeAppDir    = Join-Path $root "code-app"

# ── Preflight checks ──────────────────────────────────────────────────
$ppEnvFile = Join-Path $powerPagesDir ".env.local"
if (-not (Test-Path $ppEnvFile)) {
    Write-Host "ERROR: Missing $ppEnvFile" -ForegroundColor Red
    Write-Host "Create it with:" -ForegroundColor DarkGray
    Write-Host "  VITE_SITE_URL=https://<your-site>.powerappsportals.com" -ForegroundColor DarkGray
    Write-Host "  VITE_USE_LOCAL_AUTH=true" -ForegroundColor DarkGray
    Write-Host "  VITE_DATAVERSE_URL=https://<your-org>.crm.dynamics.com" -ForegroundColor DarkGray
    exit 1
}

$caEnvFile = Join-Path $codeAppDir ".env.local"
if (-not (Test-Path $caEnvFile)) {
    Write-Host "ERROR: Missing $caEnvFile" -ForegroundColor Red
    Write-Host "Create it with:" -ForegroundColor DarkGray
    Write-Host "  VITE_USE_DATAVERSE=true" -ForegroundColor DarkGray
    Write-Host "  VITE_DATAVERSE_URL=https://<your-org>.crm.dynamics.com" -ForegroundColor DarkGray
    exit 1
}

if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: Azure CLI not found. Install: https://aka.ms/installazurecli" -ForegroundColor Red
    exit 1
}

if (-not (Get-Command pac -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: PAC CLI not found. Install: https://aka.ms/PowerAppsCLI" -ForegroundColor Red
    exit 1
}

# ── Install dependencies if needed ────────────────────────────────────
if (-not $SkipInstall) {
    foreach ($dir in @($powerPagesDir, $codeAppDir)) {
        $nm = Join-Path $dir "node_modules"
        if (-not (Test-Path $nm)) {
            Write-Host "Installing dependencies in $($dir | Split-Path -Leaf)..." -ForegroundColor Cyan
            Push-Location $dir
            npm install
            Pop-Location
        }
    }
}

# ── Free up required ports ────────────────────────────────────────────
$ports = @(3000, 5173, 8080)
$killed = $false
foreach ($port in $ports) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    foreach ($conn in $conns) {
        $proc = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
        if ($proc) {
            Write-Host "Killing $($proc.ProcessName) (PID $($proc.Id)) on port $port" -ForegroundColor Yellow
            Stop-Process -Id $proc.Id -Force
            $killed = $true
        }
    }
}
if ($killed) { Start-Sleep -Seconds 1 }

# ── Launch ────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "Starting dev servers..." -ForegroundColor Cyan
Write-Host "  Code App    : npx vite (port 3000) + pac code run (port 8080)" -ForegroundColor White
Write-Host "  Power Pages : npm run dev (port 5173, proxy to site)" -ForegroundColor White
Write-Host ""
Write-Host "Press Ctrl+C to stop all." -ForegroundColor DarkGray
Write-Host ""

$caViteJob = Start-Job -ScriptBlock {
    param($dir)
    Set-Location $dir
    npx vite --port 3000 --strictPort 2>&1
} -ArgumentList $codeAppDir

$caProxyJob = Start-Job -ScriptBlock {
    param($dir)
    Set-Location $dir
    pac code run 2>&1
} -ArgumentList $codeAppDir

$ppJob = Start-Job -ScriptBlock {
    param($dir)
    Set-Location $dir
    npm run dev 2>&1
} -ArgumentList $powerPagesDir

$jobs = @(
    @{ Job = $caViteJob;  Label = "code-app" },
    @{ Job = $caProxyJob; Label = "code-proxy" },
    @{ Job = $ppJob;      Label = "power-pages" }
)

try {
    while ($true) {
        foreach ($j in $jobs) {
            Receive-Job -Job $j.Job 2>&1 | ForEach-Object {
                Write-Host "[$($j.Label)] $_"
            }
        }
        Start-Sleep -Milliseconds 500
    }
}
finally {
    Write-Host "`nStopping dev servers..." -ForegroundColor Yellow
    $jobs | ForEach-Object { $_.Job } | Stop-Job -PassThru | Remove-Job -Force
    Write-Host "Done." -ForegroundColor Green
}
```

## Customization

- **Code App only (no Power Pages):** Remove the `$ppJob` block and the `power-pages` preflight check.
- **Different ports:** Change `3000`, `5173`, `8080` in both the port-freeing section and the job launch commands.
- **Play URL:** After launching, use `pac code run` output or construct:
  `https://apps.powerapps.com/play/e/{ENV_ID}/app/local?_localAppUrl=http://localhost:3000&_localConnectionUrl=http://localhost:8080`
