<#
.SYNOPSIS
  Launch the real-environment run: open a watchable GitHub Copilot CLI window in
  which the AGENT provisions a fresh Sandbox environment, builds/deploys/tests a full
  Power Platform solution using the skills, and writes a realrun-config.json handshake file.

.DESCRIPTION
  This is the "ultimate real-environment run". Unlike the offline eval suite (static/live/exam),
  nothing here is canned: a real Copilot agent stands up a real environment and drives a
  real end-to-end build with the skills in this repo. You watch it happen live.

  Division of labour:
    * The agent   — creates + configures the Sandbox env, builds/deploys/tests, and (its
                    one hard contract) writes realrun-config.json so cleanup is reliable.
    * realrun    — preflight + open the window + fix the env NAME (so teardown is safe).
    * realrun-teardown — the deterministic tidy script: reads realrun-config.json, deletes the
                    env (guarded by name prefix), and removes local scratch.

  The env is NOT torn down here. Inspect the deployed solution, then run:
      npm run realrun:teardown

.EXAMPLE
  npm run realrun
.EXAMPLE
  npm run realrun -- -Region europe -AllowAll
.EXAMPLE
  npm run realrun -- -DryRun          # print the plan + seed prompt, launch nothing
#>
[CmdletBinding()]
param(
    [string] $Model = 'claude-sonnet-4.5',
    [string] $Region = 'unitedstates',
    [string] $PublisherPrefix = 'jssite',
    [string] $EnvPrefix = 'zzskill-realrun-',
    [string] $WorkDir,
    [switch] $AllowAll,
    [switch] $SameWindow,
    [switch] $DryRun
)

. (Join-Path $PSScriptRoot 'realrun-lib.ps1')
$ctx = Get-RealRunContext
$ErrorActionPreference = 'Stop'

Write-Host ''
Write-Host '  Real-environment run — launcher' -ForegroundColor White
Write-Host '  (the agent provisions, builds, deploys & tests a live solution)' -ForegroundColor DarkGray
Write-Host ''

# ---- preflight -------------------------------------------------------------
$copilot = Resolve-Tool 'copilot'
$pac     = Resolve-Tool 'pac'
$az      = Resolve-Tool 'az'
$ok = $true

if ($copilot) { Write-RealRunLine ok 'copilot CLI' $copilot } else { Write-RealRunLine x 'copilot CLI' 'not found — install GitHub Copilot CLI'; $ok = $false }
if ($pac)     { Write-RealRunLine ok 'pac CLI' $pac }         else { Write-RealRunLine x 'pac CLI' 'not found — install Power Platform CLI'; $ok = $false }
if ($az)      { Write-RealRunLine ok 'az CLI' $az }           else { Write-RealRunLine '!' 'az CLI' 'not found — agent may need it to mint tokens' }

# pac must have an active admin auth profile to create environments.
$pacAuth = & pac auth list 2>$null | Out-String
if ($pac -and $pacAuth -match '\*') { Write-RealRunLine ok 'pac auth' 'active profile found' }
elseif ($pac) { Write-RealRunLine x 'pac auth' 'no active profile — run: pac auth create'; $ok = $false }

if (Test-Path $ctx.Brief) { Write-RealRunLine ok 'brief' $ctx.Brief } else { Write-RealRunLine x 'brief' "missing: $($ctx.Brief)"; $ok = $false }

if (-not $ok) {
    Write-Host ''
    Write-Host '  Preflight failed. Fix the items marked [X] above and retry.' -ForegroundColor Red
    Write-Host ''
    exit 1
}

# ---- compute this run's identity ------------------------------------------
$stamp   = Get-Date -Format 'yyyyMMdd-HHmmss'
$envName = "$EnvPrefix$stamp"
if (-not $WorkDir) { $WorkDir = Join-Path $ctx.RunsDir $stamp }
$configPath = Join-Path $WorkDir $ctx.ConfigName

# ---- compose the seed prompt ----------------------------------------------
# The seed is short and points at the full brief. It pins the env NAME and the
# config path so teardown stays safe and deterministic.
$seed = @"
You are running the REAL-ENVIRONMENT RUN for this repository. This is a live,
end-to-end build in a real Power Platform tenant — not a simulation.

Read the full brief first: tools/realrun-brief.md (in this repo). Follow every phase.

Non-negotiable parameters for THIS run:
  * New Sandbox environment DISPLAY NAME (use exactly): $envName
  * Region:            $Region
  * Publisher prefix:  $PublisherPrefix
  * Work dir:          $WorkDir
  * Config file:       $configPath

HARD CONTRACT — do this the moment the environment exists, before building anything:
  Write $configPath as JSON (schema "realrun/v1") containing at least:
    schema, createdAtUtc, displayName ("$envName"), environmentId, environmentUrl,
    type ("Sandbox"), region ("$Region"), publisherPrefix ("$PublisherPrefix"), workDir.
  The teardown script reads this file to delete the env safely, so it MUST exist and be
  accurate even if you stop early. Re-save it if any value changes.

Then: plan -> build -> deploy -> verify the JobSite full-stack slice IN SITU using the
skills in this repo. Do NOT delete the environment when finished — the operator runs the
teardown script. End with a concise report of what worked, what didn't, and the lessons.
"@

# ---- launch plan ----------------------------------------------------------
Write-Host ''
Write-Host '  Launch plan' -ForegroundColor White
Write-RealRunLine i 'env to create' "$envName  (Sandbox, $Region)"
Write-RealRunLine i 'publisher prefix' $PublisherPrefix
Write-RealRunLine i 'work dir' $WorkDir
Write-RealRunLine i 'config (agent writes)' $configPath
Write-RealRunLine i 'model' $Model
Write-RealRunLine i 'all tools' ([string]([bool]$AllowAll))
Write-RealRunLine i 'teardown' 'npm run realrun:teardown  (after you inspect the result)'

$copilotArgs = @(
    '-C', $ctx.RepoRoot,
    '--add-dir', $ctx.RepoRoot,
    '--add-dir', $WorkDir,
    '-n', 'realrun-e2e',
    '--banner',
    '--model', $Model
)
if ($AllowAll) { $copilotArgs += '--allow-all-tools' }

if ($DryRun) {
    Write-Host ''
    Write-RealRunLine '!' 'DRY RUN' 'nothing launched; env NOT created'
    Write-Host ''
    Write-Host '  copilot ' -ForegroundColor DarkGray -NoNewline
    Write-Host (($copilotArgs -join ' ') + ' -i <seed>') -ForegroundColor DarkGray
    Write-Host ''
    Write-Host '  --- seed prompt ---' -ForegroundColor DarkGray
    Write-Host $seed
    Write-Host ''
    exit 0
}

$where = if ($SameWindow) { 'this window' } else { 'new window' }
Write-Host ''
Write-RealRunLine '..' 'launching' $where

# Materialise the scratch folder + seed file only now (real launch, not dry-run).
New-Item -ItemType Directory -Force -Path $WorkDir | Out-Null
$seedFile = Join-Path $WorkDir '_seed-prompt.txt'
Set-Content -Path $seedFile -Value $seed -Encoding UTF8

if ($SameWindow) {
    Push-Location $ctx.RepoRoot
    try { & copilot @copilotArgs -i $seed } finally { Pop-Location }
}
else {
    # Read the seed from file in the child window to dodge command-line quoting hell.
    $inner = @"
Set-Location -LiteralPath '$($ctx.RepoRoot)'
`$seed = Get-Content -LiteralPath '$seedFile' -Raw
copilot $($copilotArgs -join ' ') -i `$seed
"@
    Start-Process pwsh -WorkingDirectory $ctx.RepoRoot -ArgumentList '-NoExit', '-NoProfile', '-Command', $inner | Out-Null
    Write-RealRunLine ok 'launched' 'watch the new window; this one is free'
    Write-Host ''
}
