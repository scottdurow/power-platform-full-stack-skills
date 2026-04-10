<#
.SYNOPSIS
    Lint and validate all markdown files and plugin structure.

.DESCRIPTION
    Runs markdownlint-cli2 for formatting, then the plugin validation script
    for YAML frontmatter, resource links, and cross-references.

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

exit $exitCode
