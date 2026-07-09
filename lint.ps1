<#
.SYNOPSIS
    Lint and validate all markdown files and plugin structure.

.DESCRIPTION
    Runs markdownlint-cli2 for formatting, then validate-skills.ps1 for YAML
    frontmatter, skill-description length (GitHub Copilot limit), resource /
    cross-reference resolution, numbered-rule integrity, and marketplace tag
    casing. Exits non-zero if either step reports an error.

.EXAMPLE
    .\lint.ps1
#>

$ErrorActionPreference = "Continue"
$exitCode = 0

# ── Markdown lint ─────────────────────────────────────────────
Write-Host "Running markdownlint..." -ForegroundColor Cyan
if (Get-Command npx -ErrorAction SilentlyContinue) {
    npx markdownlint-cli2 --fix
    if ($LASTEXITCODE -ne 0) { $exitCode = 1 }
} else {
    Write-Host "  npx not found — skipping markdownlint" -ForegroundColor Yellow
}

# Skill & plugin validation
Write-Host "`nRunning validate-skills..." -ForegroundColor Cyan
& "$PSScriptRoot/scripts/validate-skills.ps1"
if ($LASTEXITCODE -ne 0) { $exitCode = 1 }

exit $exitCode
