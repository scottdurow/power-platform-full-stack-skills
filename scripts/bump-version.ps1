<#
.SYNOPSIS
    Increments the version in plugin.json and marketplace.json.

.PARAMETER Part
    Which part of the semver to bump: major, minor, or patch (default: patch).

.EXAMPLE
    .\scripts\bump-version.ps1              # 1.0.1 → 1.0.2
    .\scripts\bump-version.ps1 -Part minor  # 1.0.1 → 1.1.0
    .\scripts\bump-version.ps1 -Part major  # 1.0.1 → 2.0.0
#>
param(
    [ValidateSet("major", "minor", "patch")]
    [string]$Part = "patch"
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot

$pluginPath      = Join-Path $repoRoot ".claude-plugin\plugin.json"
$marketplacePath = Join-Path $repoRoot ".claude-plugin\marketplace.json"

# Read current version from plugin.json
$pluginJson = Get-Content $pluginPath -Raw | ConvertFrom-Json
$current = $pluginJson.version
if (-not $current) {
    Write-Error "No version field found in plugin.json"
    exit 1
}

$parts = $current -split "\."
if ($parts.Count -ne 3) {
    Write-Error "Version '$current' is not valid semver (expected major.minor.patch)"
    exit 1
}

[int]$major = $parts[0]
[int]$minor = $parts[1]
[int]$patch = $parts[2]

switch ($Part) {
    "major" { $major++; $minor = 0; $patch = 0 }
    "minor" { $minor++; $patch = 0 }
    "patch" { $patch++ }
}

$newVersion = "$major.$minor.$patch"

# Update plugin.json
$pluginJson.version = $newVersion
$pluginJson | ConvertTo-Json -Depth 10 | Set-Content $pluginPath -Encoding utf8NoBOM

# Update marketplace.json
$marketplaceJson = Get-Content $marketplacePath -Raw | ConvertFrom-Json
$marketplaceJson.plugins[0].version = $newVersion
$marketplaceJson | ConvertTo-Json -Depth 10 | Set-Content $marketplacePath -Encoding utf8NoBOM

# Update README.md
$readmePath = Join-Path $repoRoot "README.md"
$readmeContent = Get-Content $readmePath -Raw
$readmeContent = $readmeContent -replace '\*\*Version: [0-9]+\.[0-9]+\.[0-9]+\*\*', "**Version: $newVersion**"
Set-Content $readmePath -Value $readmeContent -Encoding utf8NoBOM -NoNewline

Write-Host "Version bumped: $current -> $newVersion"
