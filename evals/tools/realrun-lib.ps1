# realrun-lib.ps1 — shared helpers for the real-environment run launcher + teardown.
# Dot-sourced by realrun.ps1 and realrun-teardown.ps1. No side effects on load.

Set-StrictMode -Version Latest

# Resolve the repo / evals / tools layout from this file's location (tools/).
function Get-RealRunContext {
    $toolsDir = $PSScriptRoot
    $evalsDir = Split-Path $toolsDir -Parent
    $repoRoot = Split-Path $evalsDir -Parent
    $realrunDir  = Join-Path $evalsDir '.realrun-runs'
    [pscustomobject]@{
        ToolsDir  = $toolsDir
        EvalsDir  = $evalsDir
        RepoRoot  = $repoRoot
        RunsDir   = $realrunDir
        Brief     = Join-Path $toolsDir 'realrun-brief.md'
        ConfigName = 'realrun-config.json'
        # Safety invariant: teardown will only ever delete environments whose
        # display name starts with this prefix. Keep in sync with realrun.ps1.
        OwnedPrefix = 'zzskill-realrun-'
    }
}

# One-line status printer:  [ ok ] label            detail
function Write-RealRunLine {
    param(
        [ValidateSet('ok', 'x', 'i', '..', '!')] [string] $Status,
        [string] $Label,
        [string] $Detail = ''
    )
    $map = @{ 'ok' = @('OK ', 'Green'); 'x' = @('X  ', 'Red'); 'i' = @('i  ', 'Cyan'); '..' = @('.. ', 'DarkGray'); '!' = @('!  ', 'Yellow') }
    $tag, $color = $map[$Status]
    Write-Host ('[{0}] ' -f $tag) -ForegroundColor $color -NoNewline
    Write-Host ($Label.PadRight(26)) -NoNewline
    if ($Detail) { Write-Host $Detail -ForegroundColor DarkGray } else { Write-Host '' }
}

# Locate a runnable command, returning $null if absent.
function Resolve-Tool {
    param([string] $Name)
    $c = Get-Command $Name -ErrorAction SilentlyContinue
    if ($c) { return $c.Source } else { return $null }
}

# True when an env display name is one we are allowed to delete.
function Test-OwnedEnvName {
    param([string] $Name, [string] $Prefix)
    return ($Name -and $Prefix -and $Name.StartsWith($Prefix, [System.StringComparison]::OrdinalIgnoreCase))
}

# Query the tenant for environments as objects (EnvironmentId, EnvironmentUrl, DisplayName, Type).
function Get-RealRunEnvironments {
    $raw = & pac admin list --json 2>$null | Out-String
    if (-not $raw.Trim()) { return @() }
    try { return ($raw | ConvertFrom-Json) } catch { return @() }
}

# Find the config file the agent wrote. Newest .realrun-runs/*/realrun-config.json wins,
# unless an explicit path is supplied.
function Find-RealRunConfig {
    param([object] $Ctx, [string] $Explicit)
    if ($Explicit) {
        if (Test-Path $Explicit) { return (Resolve-Path $Explicit).Path }
        throw "Config file not found: $Explicit"
    }
    if (-not (Test-Path $Ctx.RunsDir)) { return $null }
    $hit = Get-ChildItem -Path $Ctx.RunsDir -Recurse -Filter $Ctx.ConfigName -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($hit) { return $hit.FullName } else { return $null }
}
