# Full-Stack Power Platform Project Structure

Reference folder structure for Power Platform projects that include any combination of
Code Apps, Power Pages code sites, Dataverse plugins, and ALM scripts. Use this as the
canonical layout when scaffolding new projects or reorganizing existing ones.

Not every project needs all folders — include only the ones relevant to the solution.

---

## Canonical Layout

```
<project-root>/
├── .copilot/                  # Agent workflow state — plans, state files, reports
├── .github/                   # CI/CD workflows (GitHub Actions)
├── .vscode/                   # VS Code workspace settings
├── code-app/                  # Power Apps Code App (Vite + React + TS)
├── power-pages/               # Power Pages Code Site (Vite + React + TS)
├── plugin/                    # Dataverse Plugin (C# .NET Framework 4.6.2)
├── plugin.tests/              # Plugin unit tests
├── scripts/                   # PowerShell migration & operational scripts
├── docs/                      # Planning deliverables (plan, wireframes, reports)
├── usability-tasks/           # Usability test definitions (per app)
├── .gitignore
├── README.md
└── <Project>.sln              # .NET solution file (plugin + plugin.tests)
```

---

## Folder Rules

### `scripts/` — Migration Scripts (NON-NEGOTIABLE)

All Dataverse metadata operations MUST be written as self-contained PowerShell scripts.
**Never run schema creation, updates, or configuration changes directly in the interactive
terminal.** Scripts enable version-controlled migrations that can be replayed across
environments (dev → test → prod).

| Script | Purpose | When to Create |
|--------|---------|----------------|
| `deploy-schema.ps1` | Publisher, solution, option sets, tables, columns, relationships | Phase 2 (Data Schema) |
| `deploy-custom-api.ps1` | Plugin assembly registration, Custom API + parameters | When server-side logic is needed |
| `seed-dataverse.ps1` | Realistic test data for local/dev environment | After schema is stable |
| `dev.ps1` | Starts all local dev servers | Phase 3 (Scaffold) |
| `fix-*.ps1` | Workarounds for PAC CLI bugs (e.g. web role associations) | As needed |

**Script conventions:**

- Each script is idempotent where possible (check existence before create)
- Use `az account get-access-token` for authentication (requires `az login`)
- Use `-UseBasicParsing` with `Invoke-WebRequest`
- Accept `-EnvUrl` parameter or auto-detect via `pac env who`
- Use `$ErrorActionPreference = "Stop"` at the top
- Include skip switches for individual sections (e.g. `-SkipTables`, `-SkipColumns`)

### `code-app/` — Code App Project

- Scaffolded via `create-vite` + `@microsoft/power-apps` SDK
- Feature-first `src/features/` structure — each feature has its own `components/`, `hooks/`, `models/`
- `src/generated/` is SDK-managed — never edit manually
- `src/services/` follows the IoC pattern: interfaces → in-memory impl → real impl
- `serviceRegistry.ts` auto-detects standalone localhost (in-memory) vs iframe (Dataverse)
- The `.power/` directory contains SDK schemas — committed to source control

### `power-pages/` — Power Pages Code Site

- Scaffolded via `create-vite` + `pac pages` CLI
- `.powerpages-site/` contains PAC-managed site configuration — committed to source control
- `server-logic/` contains server-side JavaScript for elevated privilege operations
- `src/services/` follows the same IoC pattern as the Code App
- `src/lib/` contains auth helpers specific to Power Pages (localAuth, powerPagesAuth)
- `src/styles/` contains CSS theme files with design tokens

### `plugin/` + `plugin.tests/` — Dataverse Plugins

- .NET Framework 4.6.2 class library (Dataverse sandbox requirement)
- Must be signed with a strong name key (`.snk`) — generated automatically by `pac plugin init`;
  never hand-create one (`sn -k`) or skip signing (`--skip-signing`)
- The `.sln` file at the project root ties plugin + tests together
- Plugin registration is handled by `scripts/deploy-custom-api.ps1`, not manual registration

### `.copilot/` — Agent State

- `state/` — workflow state files consumed by the Developer agent
- This entire folder may be git-ignored if state is transient

### `docs/` — Planning Deliverables

- `plan.md` — the consolidated implementation plan
- `wireframes/` — clickable HTML wireframes produced by the `ui-wireframes` skill
- `reports/` — code review and usability reports
- All planning deliverables go here, not in `.copilot/`

### `usability-tasks/` — Test Definitions

- One markdown file per app
- Consumed by the Usability Engineer agent for structured testing

---

## .gitignore Essentials

```gitignore
# Build output
*/dist/**/*
*/node_modules/**/*
*/bin/**/*
*/obj/**/*

# IDE
.vite/

# Playwright
.playwright-mcp/**/*

# Portal downloads
.portal-download/

# VS Code debug runtime
.vscode/server-logic-debug-runtime.cjs

# Environment secrets
.env.local
.env.*.local
```

---

## When to Include Each Folder

| Folder | Include When |
|--------|-------------|
| `code-app/` | Project has a Power Apps Code App (internal/admin-facing) |
| `power-pages/` | Project has a Power Pages code site (external/public-facing) |
| `plugin/` + `plugin.tests/` | Project needs server-side Dataverse logic (Custom APIs, business rules) |
| `scripts/` | **Always** — every project needs at least `deploy-schema.ps1` |
| `docs/` | Project went through UX design / team planning (wireframes, plan) |
| `usability-tasks/` | Project uses the Usability Engineer agent |
| `.copilot/` | **Always** — agent workflow state |
| `.github/` | Project uses GitHub Actions for CI/CD |
