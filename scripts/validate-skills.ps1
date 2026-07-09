<#
.SYNOPSIS
    Validate skill/agent structure, metadata, and cross-references.

.DESCRIPTION
    Deterministic checks that catch the classes of bug markdownlint cannot:

      1. Frontmatter    — every skills/*/SKILL.md has YAML frontmatter with
                          `name` and `description`; `name` matches its folder.
      2. Description    — description is present and under the GitHub Copilot
                          limit (1024 chars). Warns as it approaches the limit.
      3. Cross-refs     — every relative link to a `resources/`, `scripts/`,
                          `assets/`, `samples/`, `./` or `../` .md/.ps1/.js/.html
                          file resolves to a file that actually exists.
      4. Rule numbering — a run of `## N.` headings (a numbered rule catalog)
                          has no duplicate or skipped numbers.
      5. Marketplace    — `tags`/`keywords` in .claude-plugin/marketplace.json
                          (and marketplace.json, if present) are kebab-case.

    Exits 1 if any ERROR is found, 0 otherwise. WARNINGS never fail the build.

.PARAMETER Quiet
    Only print errors and warnings (suppress the per-file OK lines).

.EXAMPLE
    .\scripts\validate-skills.ps1
#>
[CmdletBinding()]
param(
    [switch]$Quiet
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent

$script:errors = [System.Collections.Generic.List[string]]::new()
$script:warnings = [System.Collections.Generic.List[string]]::new()

function Add-Error([string]$msg) { $script:errors.Add($msg) }
function Add-Warning([string]$msg) { $script:warnings.Add($msg) }

# Turn an absolute path into a repo-relative one for readable messages.
function Get-RelPath([string]$path) {
    $full = [System.IO.Path]::GetFullPath($path)
    $rootFull = [System.IO.Path]::GetFullPath($root)
    if ($full.StartsWith($rootFull)) {
        return $full.Substring($rootFull.Length).TrimStart('\', '/') -replace '\\', '/'
    }
    return $path
}

# Skill root for a file under skills/<skill>/... — references in this repo are
# written relative to the skill root (e.g. a resources/ file links to
# `resources/x.md` or `../other-skill/resources/y.md`), so cross-reference
# checks resolve against BOTH the file's own dir and its skill root.
function Get-SkillRoot([string]$filePath) {
    $full = [System.IO.Path]::GetFullPath($filePath)
    $skillsRoot = [System.IO.Path]::GetFullPath((Join-Path $root 'skills'))
    if (-not $full.StartsWith($skillsRoot)) { return $null }
    $relPart = $full.Substring($skillsRoot.Length).TrimStart('\', '/')
    $seg = ($relPart -split '[\\/]')[0]
    if (-not $seg) { return $null }
    return (Join-Path $skillsRoot $seg)
}

$MaxDescription = 1024
$WarnDescription = 900

# Kebab-case: lowercase alphanumeric segments joined by single hyphens.
$KebabPattern = '^[a-z0-9]+(?:-[a-z0-9]+)*$'

# Reference resolution policy (tuned to this repo's conventions):
#  - Markdown links `[text](target)` are deliberate hyperlinks — any relative
#    .md/.ps1/.js/.html target with a repo-path prefix must resolve.
#  - Inline-code refs are only checked for `.md` docs. Inline `.ps1`/`.js`/
#    `.html` refs in this repo are almost always files the skill tells the USER
#    to create in THEIR project (e.g. `scripts/deploy-schema.ps1`,
#    `./assets/index.js`) or illustrative example names — not repo files.
$LinkPrefixes = @('resources/', 'scripts/', 'assets/', 'samples/', './', '../')
$DocPrefixes = @('resources/', 'samples/', './', '../')

function Test-IsUrl([string]$t) { return ($t -match '^[a-z]+://') -or $t.StartsWith('mailto:') }

function Test-IsLinkTarget([string]$t) {
    if (Test-IsUrl $t) { return $false }
    if ($t -notmatch '\.(md|ps1|js|html)$') { return $false }
    foreach ($p in $LinkPrefixes) { if ($t.StartsWith($p)) { return $true } }
    return $false
}

function Test-IsInlineDocRef([string]$t) {
    if (Test-IsUrl $t) { return $false }
    if ($t -notmatch '\.md$') { return $false }
    foreach ($p in $DocPrefixes) { if ($t.StartsWith($p)) { return $true } }
    return $false
}

# ── 1-4: per-file checks over skills/ ──────────────────────────────────────
$skillDirs = Get-ChildItem -Path (Join-Path $root 'skills') -Directory -ErrorAction SilentlyContinue

foreach ($dir in $skillDirs) {
    $skillFile = Join-Path $dir.FullName 'SKILL.md'
    if (-not (Test-Path $skillFile)) {
        Add-Error "$($dir.Name): missing SKILL.md"
        continue
    }

    $content = Get-Content $skillFile -Raw
    $rel = Get-RelPath $skillFile

    # Frontmatter block: --- ... --- at the very start.
    $fmMatch = [regex]::Match($content, '(?s)^\uFEFF?---\s*\r?\n(.*?)\r?\n---\s*(?:\r?\n|$)')
    if (-not $fmMatch.Success) {
        Add-Error "${rel}: missing YAML frontmatter (--- block at top)"
        continue
    }
    $fm = $fmMatch.Groups[1].Value

    # name
    $nameMatch = [regex]::Match($fm, '(?m)^name:\s*(.+?)\s*$')
    if (-not $nameMatch.Success) {
        Add-Error "${rel}: frontmatter missing 'name'"
    }
    else {
        $name = $nameMatch.Groups[1].Value.Trim('"', "'", ' ')
        if ($name -ne $dir.Name) {
            Add-Error "${rel}: name '$name' does not match folder '$($dir.Name)'"
        }
    }

    # description (inline or folded/literal block scalar)
    $descMatch = [regex]::Match($fm, '(?ms)^description:\s*(.*?)(?=^[A-Za-z][\w-]*:\s|\z)')
    if (-not $descMatch.Success -or [string]::IsNullOrWhiteSpace($descMatch.Groups[1].Value)) {
        Add-Error "${rel}: frontmatter missing 'description'"
    }
    else {
        $descRaw = $descMatch.Groups[1].Value.Trim()
        # Strip a leading block scalar indicator (>- , |, >, etc.) then fold whitespace.
        $descRaw = $descRaw -replace '^[>|][-+0-9]*\s*', ''
        $desc = ($descRaw -replace '\s+', ' ').Trim()
        $len = $desc.Length
        if ($len -ge $MaxDescription) {
            Add-Error "${rel}: description is $len chars; must be under $MaxDescription (GitHub Copilot limit)"
        }
        elseif ($len -ge $WarnDescription) {
            Add-Warning "${rel}: description is $len chars; approaching the $MaxDescription limit"
        }
    }
}

# Cross-references + rule numbering across ALL markdown under skills/
$mdFiles = Get-ChildItem -Path (Join-Path $root 'skills') -Recurse -Filter '*.md' -ErrorAction SilentlyContinue
foreach ($md in $mdFiles) {
    $content = Get-Content $md.FullName -Raw
    $rel = Get-RelPath $md.FullName
    $dirPath = Split-Path $md.FullName -Parent
    $skillRoot = Get-SkillRoot $md.FullName

    # --- cross-references ---
    $targets = [System.Collections.Generic.HashSet[string]]::new()
    # Markdown links: [text](target) — check relative doc/script/asset targets.
    foreach ($m in [regex]::Matches($content, '\[[^\]]*\]\(([^)#\s]+)(?:#[^)]*)?\)')) {
        $t = $m.Groups[1].Value
        if (Test-IsLinkTarget $t) { [void]$targets.Add($t) }
    }
    # Inline-code doc refs: `path.md`. Strip markdown-link constructs first so a
    # link's backticked TEXT (e.g. [`scripts/x.ps1`](https://...)) isn't scanned.
    $stripped = [regex]::Replace($content, '\[[^\]]*\]\([^)]*\)', '')
    foreach ($m in [regex]::Matches($stripped, '`([^`]+?\.md)`')) {
        $t = $m.Groups[1].Value
        if (Test-IsInlineDocRef $t) { [void]$targets.Add($t) }
    }
    foreach ($t in $targets) {
        $candidates = @((Join-Path $dirPath $t))
        if ($skillRoot) { $candidates += (Join-Path $skillRoot $t) }
        $found = $false
        foreach ($c in $candidates) {
            if (Test-Path $c) { $found = $true; break }
        }
        if (-not $found) {
            Add-Error "${rel}: broken reference -> $t"
        }
    }

    # --- numbered rule catalog: '## N. ...' headings ---
    $nums = [System.Collections.Generic.List[int]]::new()
    foreach ($m in [regex]::Matches($content, '(?m)^##\s+(\d+)\.\s')) {
        $nums.Add([int]$m.Groups[1].Value)
    }
    if ($nums.Count -ge 3) {
        $seen = @{}
        foreach ($n in $nums) {
            if ($seen.ContainsKey($n)) {
                Add-Error "${rel}: duplicate numbered heading '## $n.'"
            }
            $seen[$n] = $true
        }
        $expected = $nums[0]
        foreach ($n in $nums) {
            if ($n -ne $expected -and -not $seen.ContainsKey($expected)) {
                Add-Warning "${rel}: numbered headings skip from expected $expected to $n"
            }
            $expected = $n + 1
        }
    }
}

# ── 5: marketplace keyword/tag kebab-case ──────────────────────────────────
$marketplaceFiles = @(
    (Join-Path $root '.claude-plugin/marketplace.json'),
    (Join-Path $root 'marketplace.json')
) | Where-Object { Test-Path $_ }

foreach ($mf in $marketplaceFiles) {
    $rel = Get-RelPath $mf
    try {
        $json = Get-Content $mf -Raw | ConvertFrom-Json
    }
    catch {
        Add-Error "${rel}: invalid JSON ($($_.Exception.Message))"
        continue
    }
    $plugins = @()
    if ($json.plugins) { $plugins = $json.plugins }
    foreach ($p in $plugins) {
        foreach ($field in @('tags', 'keywords')) {
            $vals = $p.$field
            if ($null -eq $vals) { continue }
            foreach ($v in $vals) {
                if ($v -isnot [string]) {
                    Add-Error "${rel}: plugin '$($p.name)' $field entry is not a string"
                    continue
                }
                if ($v -notmatch $KebabPattern) {
                    Add-Error "${rel}: plugin '$($p.name)' $field '$v' is not kebab-case"
                }
            }
        }
    }
}

# ── report ─────────────────────────────────────────────────────────────────
if (-not $Quiet) {
    Write-Host "Validated $($skillDirs.Count) skill(s), $($mdFiles.Count) markdown file(s)." -ForegroundColor Gray
}

foreach ($w in $script:warnings) { Write-Host "WARN  $w" -ForegroundColor Yellow }
foreach ($e in $script:errors) { Write-Host "ERROR $e" -ForegroundColor Red }

if ($script:errors.Count -gt 0) {
    Write-Host "`nvalidate-skills: $($script:errors.Count) error(s), $($script:warnings.Count) warning(s)." -ForegroundColor Red
    exit 1
}

Write-Host "validate-skills: OK ($($script:warnings.Count) warning(s))." -ForegroundColor Green
exit 0
