<#
.SYNOPSIS
  Tear down the real-environment run: delete the Sandbox the agent created and
  remove local scratch. Reads the realrun-config.json handshake file the agent wrote.

.DESCRIPTION
  Deterministic, safe cleanup for `npm run realrun`. It:
    1. Finds the newest .realrun-runs/<stamp>/realrun-config.json (or -Config <path>).
    2. Refuses unless the recorded display name starts with the owned prefix
       (zzskill-realrun-) — a hard guard so it can never delete a real environment.
    3. Cross-checks the environment against the live tenant before deleting.
    4. Deletes the environment (pac admin delete) and removes the local work dir.

  Safe to run repeatedly; if nothing is found it exits cleanly.

.EXAMPLE
  npm run realrun:teardown
.EXAMPLE
  npm run realrun:teardown -- -Yes            # skip the confirmation prompt
.EXAMPLE
  npm run realrun:teardown -- -DryRun         # show what would be deleted, delete nothing
.EXAMPLE
  npm run realrun:teardown -- -Config evals/.realrun-runs/20260101-120000/realrun-config.json
#>
[CmdletBinding()]
param(
    [string] $Config,
    [switch] $Yes,
    [switch] $KeepFiles,
    [switch] $DryRun
)

. (Join-Path $PSScriptRoot 'realrun-lib.ps1')
$ctx = Get-RealRunContext
$ErrorActionPreference = 'Stop'

Write-Host ''
Write-Host '  Real-environment run — teardown' -ForegroundColor White
Write-Host ''

# ---- locate the handshake file --------------------------------------------
$configPath = Find-RealRunConfig -Ctx $ctx -Explicit $Config
if (-not $configPath) {
    Write-RealRunLine i 'nothing to tear down' "no $($ctx.ConfigName) under $($ctx.RunsDir)"
    Write-Host ''
    exit 0
}
Write-RealRunLine ok 'config' $configPath

try { $cfg = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json }
catch { Write-RealRunLine x 'config' "unreadable JSON: $($_.Exception.Message)"; exit 1 }

$displayName = [string]$cfg.displayName
$envId       = [string]$cfg.environmentId
$envUrl      = [string]$cfg.environmentUrl
$workDir     = if ($cfg.PSObject.Properties.Name -contains 'workDir' -and $cfg.workDir) { [string]$cfg.workDir } else { Split-Path $configPath -Parent }

Write-RealRunLine i 'env name' $displayName
Write-RealRunLine i 'env id' ($envId ? $envId : '(none recorded)')
Write-RealRunLine i 'env url' ($envUrl ? $envUrl : '(none recorded)')
Write-RealRunLine i 'work dir' $workDir

# ---- SAFETY GUARD: only ever delete our own throwaway envs -----------------
if (-not (Test-OwnedEnvName -Name $displayName -Prefix $ctx.OwnedPrefix)) {
    Write-Host ''
    Write-RealRunLine x 'refusing to delete' "name does not start with '$($ctx.OwnedPrefix)'"
    Write-Host '  This is a safety guard against deleting a real environment.' -ForegroundColor Red
    Write-Host '  Local files were left untouched.' -ForegroundColor DarkGray
    Write-Host ''
    exit 1
}

# ---- cross-check against the live tenant -----------------------------------
$pac = Resolve-Tool 'pac'
$targetIdForDelete = $envId
$existsInTenant = $false
if ($pac) {
    $envs = Get-RealRunEnvironments
    $match = $envs | Where-Object {
        ($envId -and $_.EnvironmentId -eq $envId) -or
        ($envUrl -and $_.EnvironmentUrl -and ($_.EnvironmentUrl.TrimEnd('/') -eq $envUrl.TrimEnd('/')))
    } | Select-Object -First 1

    if ($match) {
        $existsInTenant = $true
        if (-not (Test-OwnedEnvName -Name $match.DisplayName -Prefix $ctx.OwnedPrefix)) {
            Write-Host ''
            Write-RealRunLine x 'refusing to delete' "live env '$($match.DisplayName)' fails the name guard"
            Write-Host ''
            exit 1
        }
        if (-not $targetIdForDelete) { $targetIdForDelete = $match.EnvironmentId }
        Write-RealRunLine ok 'tenant check' "found '$($match.DisplayName)' ($($match.Type))"
    }
    else {
        Write-RealRunLine '!' 'tenant check' 'env not found — may already be deleted'
    }
}
else {
    Write-RealRunLine '!' 'pac CLI' 'not found — cannot delete env, will only tidy files'
}

# ---- confirm ---------------------------------------------------------------
$willDeleteEnv = $existsInTenant -and $pac
Write-Host ''
Write-Host '  Plan' -ForegroundColor White
if ($willDeleteEnv) { Write-RealRunLine '!' 'delete env' "$displayName  ($targetIdForDelete)" } else { Write-RealRunLine i 'delete env' 'skipped (not present / no pac)' }
if ($KeepFiles)     { Write-RealRunLine i 'remove files' "kept: $workDir" }                       else { Write-RealRunLine '!' 'remove files' $workDir }

if ($DryRun) {
    Write-Host ''
    Write-RealRunLine '!' 'DRY RUN' 'nothing deleted'
    Write-Host ''
    exit 0
}

if (-not $Yes) {
    Write-Host ''
    $ans = Read-Host '  Proceed with teardown? Type "yes" to confirm'
    if ($ans -ne 'yes') { Write-Host '  Aborted. Nothing changed.' -ForegroundColor Yellow; Write-Host ''; exit 0 }
}

# ---- delete the environment ------------------------------------------------
if ($willDeleteEnv) {
    Write-Host ''
    Write-RealRunLine '..' 'deleting env' 'pac admin delete (may take a few minutes)'
    & pac admin delete --environment $targetIdForDelete --max-async-wait-time 60
    if ($LASTEXITCODE -eq 0) { Write-RealRunLine ok 'env deleted' $displayName }
    else { Write-RealRunLine x 'env delete failed' "pac exit $LASTEXITCODE — delete it manually in the admin center"; }
}

# ---- tidy local scratch ----------------------------------------------------
if (-not $KeepFiles) {
    if (Test-Path $workDir) {
        Remove-Item -LiteralPath $workDir -Recurse -Force -ErrorAction SilentlyContinue
        Write-RealRunLine ok 'files removed' $workDir
    }
}

Write-Host ''
Write-RealRunLine ok 'teardown complete' ''
Write-Host ''
