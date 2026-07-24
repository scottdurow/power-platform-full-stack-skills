<!-- markdownlint-disable MD024 -->

# Code App Development Process

## Contents

- [Phase 1 — Plan](#phase-1--plan)
- [Phase 2 — Data Schema](#phase-2--data-schema)
- [Phase 3 — Scaffold Project](#phase-3--scaffold-project)
- [Phase 4 — Service Layer + UI (In-Memory)](#phase-4--service-layer--ui-in-memory)
- [Phase 5 — Connect Real Backend](#phase-5--connect-real-backend)
- [Phase 6 — Build & Deploy](#phase-6--build--deploy)
Single reference for the end-to-end Code App workflow. Each phase lists what to do, which skills/resources to load, and the gate checklist before moving on.

**Rules that apply to every phase:**

- No authentication code — the Power Apps host handles Entra ID auth
- No calls to `initialize()` — removed in SDK v1.0
- Not PCF — use `getContext()` and generated services, not `context.webAPI` or `Xrm.WebApi`
- SDK minimum version `@microsoft/power-apps` `1.0.3` — do NOT use 1.0.0
- Always authenticate with device code: `pac auth create --deviceCode`

---

## Phase 1 — Plan

**Goal:** Produce a plan document. No code, no scaffolding.

### Preflight

- [ ] User has a clear idea of what the app should do
- [ ] Target Power Platform environment exists (or user knows they need one)
- [ ] User understands Code App limitations — see `resources/overview.md`

If the description is vague, the `team-planning` skill includes prompt guidance and
solution archetypes to help decompose it.

### Information to Gather

| Question | Why It Matters |
| --- | --- |
| Who uses this app? (personas/roles) | Security model, navigation, views |
| What data does the app manage? | Data schema |
| Are there **existing tables/data sources** to use? | Determines whether Phase 2 creates new schema or maps existing |
| What are the key screens/workflows? | Screen inventory |
| What is the data source? (Dataverse, Azure SQL, other) | Phase 2 approach |
| Are there operations needing **elevated privileges, transactions, or cross-app reuse**? | Server-side Custom API plugins vs client-side OData (see `../dataverse-solution-web-api/resources/logic-custom-api-plugins.md`) |
| Are there operations where **two users could act on the same record simultaneously** (e.g., register for limited-capacity event, reserve a resource, claim an item)? | Requires update-as-lock concurrency pattern in the plugin — see Pattern 4 in `logic-custom-api-plugins.md`. A lock column must be added to the schema. |
| Is there an existing solution this lives alongside? | Solution strategy |
| Publisher prefix? (e.g., `cnt`) | Solution creation |
| Deployment target? (single env or dev/test/prod) | ALM approach |

### When Is Planning Required?

| Planning Required | Planning NOT Required |
|---|---|
| New features or new entities | Single-line bug fixes |
| Multi-file structural changes | Documentation-only updates |
| Data source additions or changes | Workflow state / memory bank updates |
| UI restructuring or new screens | Predefined connector add workflows |
| Security model changes | Cosmetic styling tweaks |

For tasks in the "NOT Required" column, skip Phase 1 and proceed directly to the appropriate phase. For everything else, plan first.

### Steps

1. **Load skill: `team-planning`** — this is the primary planning mechanism. It orchestrates Data Modeler, UX Designer, and The Critic to debate and refine the plan. When it asks about frontend type, select **Code App**. If `runSubagent` is unavailable it falls back to single-agent structured planning.

2. **Confirm IoC development strategy.** Load skill: `ioc-development-pattern`. Note in the plan that Phase 4 builds UI against in-memory mock data first; Phase 5 swaps to real data sources one entity at a time.

3. **Review canonical project structure.** Load `resources/project-structure.md`. The plan should identify which top-level folders are needed for this project (code-app, power-pages, plugin, scripts, etc.).

4. **User review.** Present the plan. Do NOT proceed without approval. User validates: entity list, screen inventory, business rules, security model, open questions.

### Planning Checklist (for simple scenarios without full team-planning)

When the task warrants planning but doesn't need the full Data Modeler + UX Designer + Critic debate (e.g., adding a single entity, a small feature), verify these items before exiting planning:

- [ ] **What files will change** — list every file that will be created or modified
- [ ] **What each change does** — one-line summary per file
- [ ] **Dependencies / prerequisites** — packages, schema, connections, permissions
- [ ] **Risks / rollback** — what could break, how to undo
- [ ] **Testing approach** — how to verify the change works

### ✅ Gate

- [ ] Plan document produced (data model, screens, security)
- [ ] **Existing tables identified** — which tables already exist vs. need creation
- [ ] **Server-side logic identified** — operations needing Custom API plugins (elevated privileges, transactions, cross-app reuse) vs client-side OData
- [ ] **Concurrency analysis done** — any bounded-resource operations (capacity, inventory, reservations) flagged for update-as-lock pattern, lock columns included in schema
- [ ] User approved the plan
- [ ] Data source type decided
- [ ] Entity list finalized
- [ ] Publisher prefix and solution name decided (if Dataverse)
- [ ] IoC development approach confirmed

---

## Phase 2 — Data Schema

**Goal:** Ensure the backend schema exists — either by creating new tables or by verifying/extending existing ones.

### Preflight

- [ ] Phase 1 plan approved
- [ ] Data source type decided
- [ ] Entity list with fields and relationships documented
- [ ] User has admin/maker access to the target environment

### Steps

#### Path A: Dataverse

**Load skill: `dataverse-solution-web-api`**

1. **Inventory existing tables.** Before creating anything, check which tables from the plan already exist in the environment. Only create what's missing.
2. If creating new tables: write a `scripts/deploy-schema.ps1` PowerShell script that creates publisher + solution → global option sets → tables → columns → relationships → publish. **Never run schema creation commands directly in the interactive terminal** — all metadata operations go into scripts for version-controlled migrations. See `resources/project-structure.md` for script conventions.
3. **Load skill: `dataverse-data-review`** — validate the schema (new and existing) for permanent design mistakes.

Read `resources/dataverse-integration.md` for Dataverse-specific details.

#### Path B: Azure SQL

1. Inventory existing tables/procedures. Only create what's missing.
2. Create tables → stored procedures → configure Entra ID auth → configure firewall.

Read `resources/connector-azure-sql.md` for complete setup.

#### Path C: Other Connectors

1. Verify the connection exists in the environment.
2. Get the connection ID via `pac connection list`.
3. Document connector type and parameters (site URL, dataset, etc.).

Read `resources/connector-integration.md` for connector details.

#### If the user already has a complete schema

Skip creation steps. Document which tables/procedures exist and their logical names for use in Phase 5. Still run `dataverse-data-review` if Dataverse.

### ✅ Gate

- [ ] All required tables/procedures exist (created or pre-existing)
- [ ] Schema validated (via `dataverse-data-review` for Dataverse)
- [ ] Connection IDs noted (for Azure SQL / connectors)
- [ ] Customizations published (if Dataverse changes were made)
- [ ] All non-Dataverse connections verified via `pac connection list`
- [ ] All Dataverse metadata operations captured in `scripts/` as PowerShell scripts

---

## Phase 3 — Scaffold Project

**Goal:** Vite + React + Power Apps SDK project with a passing build.
Follow the canonical project structure from `resources/project-structure.md`.

### Preflight

- [ ] Node.js 22+ installed — `node --version` (must be 22.x or later; `pac code add-data-source` rejects Node 20 and earlier)
- [ ] npm installed — `npm --version`
- [ ] Power Platform CLI installed — `pac`
- [ ] PAC CLI version check — `pac --version` (must be 1.51.1 or later for `pac code add-data-source`)
- [ ] Code Apps enabled on the environment — `powerApps_AllowCodeApps` set via the [`power-platform-api`](../../power-platform-api/SKILL.md) skill (scripted `apply`, not a manual toggle; see `overview.md` → *Administrator Configuration*)

### Information to Gather

| Question | Default | Why It Matters |
| --- | --- | --- |
| **Scaffold approach** | Standard Vite | Code Apps template vs. fresh Vite project |
| **App display name** | From Phase 1 plan | Used in `pac code init --displayname` |
| **Environment ID or URL** | User must provide | Needed for `pac env select` |
| **Project directory name** | kebab-case of app name | Where the project is created |

### Steps

1. **Scaffold the project.** Ask the user which approach they prefer:

   **Option A: Standard Vite (recommended)** — fresh, up-to-date, no opinionated extras:

   ```bash
   npx degit vitejs/vite/packages/create-vite/template-react-ts <project-name>
   cd <project-name>
   npm install
   npm install @microsoft/power-apps@^1.0.3
   npm install --save-dev @microsoft/power-apps-vite@^1.0.2
   ```

   > **Why `degit` instead of `npm create vite@latest`?** The `create-vite` command launches
   > an interactive framework/variant selector that hangs in non-interactive terminals (e.g.,
   > agent-driven automation). Using `degit` clones the template directly without prompts.
   > If running interactively, `npm create vite@latest <name> -- --template react-ts` also works.

   **Option B: Code Apps template** — pre-configured but may be outdated or opinionated:

   ```bash
   npx degit github:microsoft/PowerAppsCodeApps/templates/vite <project-name>
   cd <project-name>
   npm install
   ```

   If using the template, verify SDK version immediately: `npm ls @microsoft/power-apps` must show at least `1.0.3` (not 1.0.0) — upgrade if older.

2. **Authenticate and select environment** (always use device code):

   ```bash
   pac auth create --deviceCode
   ```

   **Environment selection priority:**
   1. If `power.config.json` already exists and contains `environmentId` — use it. No need for `pac env select`.
   2. If the user provided an environment ID or URL in the conversation — use `pac env select --environment <id>`.
   3. Otherwise, run `pac env list` and ask the user to pick from the list.

   Never override the environment silently. If `power.config.json` already points to an environment and the user names a different one, confirm before switching.

   ```bash
   pac env select --environment <environment-id>
   pac code init --displayname "<App Display Name>"
   ```

   This creates `power.config.json`. If `pac code init` fails with "does not allow this operation", enable `powerApps_AllowCodeApps` via the Power Platform API — see `resources/troubleshooting.md` and `../power-platform-api/SKILL.md`.

3. **Configure Vite** — the `vite.config.ts` must include the Power Apps plugin AND relative base path:

   ```typescript
   import { defineConfig } from "vite";
   import react from "@vitejs/plugin-react";
   import { powerApps } from "@microsoft/power-apps-vite/plugin";

   export default defineConfig({
     plugins: [react(), powerApps()],
     base: './',  // CRITICAL — without this, deployed app shows blank screen
   });
   ```

   If scaffolded with Option A, replace the default vite.config with this. Verify: `npm ls @microsoft/power-apps` must show at least `1.0.3`.

4. **Set up dual-server development:**

   ```bash
   npm install --save-dev concurrently
   ```

   Configure `package.json` scripts:

   ```json
   {
     "scripts": {
       "dev": "concurrently \"npm:dev:vite\" \"npm:dev:pac\"",
       "dev:vite": "vite --port 5173",
       "dev:pac": "pac code run --port 8081 --appUrl http://localhost:5173",
       "build": "tsc -b && vite build",
       "lint": "eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0"
     }
   }
   ```

5. **Install core dependencies:**

   ```bash
   npm install @fluentui/react-components @fluentui/react-icons @tanstack/react-query
   npm install react-router-dom
   ```

6. **Set up project structure.** Load skill: `ui-vite-react` — follow its feature-first layout. Add a `generated/` directory at the `src/` level (populated by `pac code add-data-source` in Phase 5 — do NOT edit it).

7. **Set up providers in App.tsx.** Load skill: `ui-fluentui-react` for `FluentProvider` setup. Load skill: `ioc-development-pattern` for `QueryClientProvider` configuration.

8. **Verify the build:**

   ```bash
   npm run build
   ```

   Must exit code 0. Check `dist/index.html` uses relative paths (`./assets/...`).

   > **Strict mode note:** The template uses TypeScript strict mode. Unused imports cause build failures (`TS6133`). When scaffolding or adding new files, remove any imports you don't use before building. This is expected behavior — not a bug.

9. **Development standards:**
   - **Show app version in the UI.** Display the version (from `package.json`) in a page footer or settings/about area. This makes it immediately clear which version is deployed.
   - **Dark mode default.** Use the Fluent UI `webDarkTheme` as the default theme. If adding a theme toggle, persist the user's choice to `localStorage`.

### ✅ Gate

- [ ] `pac code init` succeeded — `power.config.json` exists with valid `appId`
- [ ] `vite.config.ts` has `powerApps()` plugin AND `base: './'`
- [ ] `@microsoft/power-apps` is at least `1.0.3`
- [ ] Dual-server scripts in `package.json`
- [ ] `npm run build` exits code 0
- [ ] `dist/index.html` uses relative paths
- [ ] Feature-first directory structure under `src/features/`
- [ ] `FluentProvider` + `QueryClientProvider` in App.tsx
- [ ] No auth code, no `initialize()` calls

---

## Phase 4 — Service Layer + UI (In-Memory)

**Goal:** Fully functional app using in-memory data. No backend connection yet.

### Preflight

- [ ] Phase 3 build passes
- [ ] Entity list and screen inventory from Phase 1 available
- [ ] `ioc-development-pattern` skill loaded

### Steps

**Load skill: `ioc-development-pattern`** — the primary reference for steps 1–5.

1. **Domain models** — per entity in `src/features/[entity]/models/`. IoC skill defines the pattern (model, CreateDto, UpdateDto, Filters).
2. **Service interfaces** — per entity in `src/features/[entity]/services/`. Standard CRUD + custom operations.
3. **In-memory implementations** — per entity. Seed with realistic test data.
4. **Service registry** — in `src/shared/services/`. Register all in-memory services at startup.
5. **React Query hooks** — per entity in `src/features/[entity]/hooks/`. Query key factory, list/detail queries, mutation hooks with cache invalidation.
6. **Feature components.** Load skill: `ui-fluentui-react`. Build list view, detail view, create/edit form, delete confirmation per entity. Build shared components (StatusBadge, EmptyState, ConfirmDialog, ErrorBanner).
7. **Routing.** Load skill: `ui-vite-react` — for `react-router-dom` patterns.
8. **Test all CRUD flows** — list, create, read, update, delete, error handling, navigation, loading states.

**Entity order:** Implement entities with no lookups first, then entities with lookups, then junction entities. Complete steps 1–6 fully per entity before moving to the next.

### ✅ Gate

- [ ] Domain models, service interfaces, in-memory services, registry, and hooks for every entity
- [ ] All CRUD flows work in-memory (list, create, read, update, delete)
- [ ] Empty/error/loading states render correctly
- [ ] `npm run build` passes
- [ ] No auth code, no `initialize()`, no hardcoded data in components
- [ ] **User has tested and approved the UI**

---

## Phase 5 — Connect Real Backend

**Goal:** Swap in-memory services for real data sources, one entity at a time.

### Preflight

- [ ] Phase 4 complete — all CRUD flows work in-memory
- [ ] Schema exists (Phase 2) — tables/procedures/connections ready
- [ ] `pac auth` connected — run `pac auth who`
- [ ] Dual-server works — `npm run dev` starts Vite (5173) + pac code run (8081)
- [ ] Browser PNA disabled if Chrome/Edge Dec 2025+ — see `resources/troubleshooting.md`

### Steps

1. **Add data sources via CLI** — generates typed files in `generated/`:
   - Dataverse: `pac code add-data-source -a dataverse -t <table-logical-name>`
   - Azure SQL: `pac code add-data-source -a "shared_sql" -c "<conn-id>" -d "<server>,<db>" -sp "dbo.<Proc>"`
   - Other: `pac code add-data-source -a <api-id> -c <conn-id>` (tabular: add `-d <dataset> -t <table>`)

   **Connection discovery:** If you need a connection ID and don't have one, run:

   ```bash
   pac connection list
   ```

   This lists all connections in the current environment with their IDs and API names.
   If the needed connection doesn't exist, the user must create it at:
   `https://make.powerapps.com/environments/<environment-id>/connections`

   Read: `resources/dataverse-integration.md`, `resources/connector-azure-sql.md`, or `resources/connector-integration.md`.

2. **Verify generated files** compile: `npx tsc --noEmit`. If broken, delete `generated/` and re-run.

3. **Inspect generated service files** for large or complex connectors. Generated files can be thousands of lines. Scan them to understand:
   - What methods/operations are available
   - Parameter types and return types
   - Any naming quirks (e.g., `HttpRequest` for Azure DevOps generic REST calls)

   This avoids trial-and-error when writing service implementations.

4. **Create real service implementations** per entity — wrap generated service, map types to domain models, handle Dataverse gotchas (strip system-managed fields, boolean casting). See the Dataverse Gotchas section in the main SKILL.md.

5. **Swap in registry.** Load skill: `ioc-development-pattern` — follow its incremental backend migration pattern. Swap one entity at a time in `registerServices.ts`.

6. **Test through dual-server (`pac code run`)** — port 8081 — per entity. This is the critical validation step. Do NOT rush to deployment.

7. **Repeat** steps 1–6 for all entities. Dependency order: swap lookup targets before dependents.

8. **Access context** if needed: `getContext()` from `@microsoft/power-apps/app` — only available via pac code run. See `resources/sdk-api.md`.

9. **Full dual-server integration testing.** After ALL entities are swapped to real backend, perform exhaustive testing through the dual-server approach (`pac code run` on port 8081, Vite on 5173). This is NOT optional and MUST be completed before Phase 6.

#### Dual-Server Testing Protocol

The dual-server approach (`pac code run`) loads your app under the Power Apps URL with full Dataverse auth but serves code from localhost with hot reload. This is the ONLY way to validate real backend integration before deployment.

**a. Verify sample data exists in Dataverse:**

- Before testing, confirm that representative sample data exists for EVERY entity in Dataverse
- Sample data should cover: normal records, edge cases (empty fields, max-length values, special characters), related records across lookups, records in different states/statuses
- If sample data is missing or insufficient, create it via scripts in the `scripts/` folder (never manually in the interactive terminal)
- Document what sample data was created so it can be reproduced in other environments

**b. Test every screen and workflow end-to-end:**

- Navigate to every page/route in the app
- Perform full CRUD (create, read, update, delete) for every entity
- Test lookup fields populate correctly with related data
- Test filtering, sorting, and search (if applicable) — verify results match expectations
- Test pagination — verify correct page counts and data on each page
- Test form validation — submit invalid data, verify error messages
- Verify creates/updates/deletes persist across browser refresh

**c. Inspect network traces (DevTools Network tab) — MANDATORY:**

Open browser DevTools → Network tab and inspect EVERY OData request. This catches silent bugs that appear to work in the UI but are inefficient or incorrect.

| Check | What to Look For | Why It Matters |
|---|---|---|
| **`$select`** | Every GET request uses `$select` with only needed columns | Without `$select`, Dataverse returns ALL columns — slow and wasteful |
| **`$filter`** | Filter/search params are sent server-side, not applied client-side | Client-side filtering on paged data returns wrong results |
| **`$orderby`** | Sort params are sent server-side | Client-side sorting on paged data is incorrect |
| **`$top` / `$skip`** | Pagination params are correct | Wrong offsets cause duplicate or missing records |
| **`$expand`** | Lookups use `$expand` correctly (or separate requests) | Missing expand = missing related data |
| **Response codes** | All responses are 200/201/204 — no 4xx/5xx | Silent 403/404 errors hide broken permissions or wrong table names |
| **Payload size** | Responses are reasonably sized (not returning thousands of records) | Missing `$top` or `$select` causes performance problems |
| **No duplicate requests** | Same data isn't fetched multiple times on page load | Duplicate fetches indicate React Query misconfiguration |
| **Create/Update payloads** | No system-managed fields (`ownerid`, `createdon`, `statecode`, primary key on create) | Sending these causes 400/500 errors or silent data corruption |
| **Boolean values** | Sent as `true`/`false` not `0`/`1` in the request body | Wrong type can cause Dataverse to reject or misinterpret |

**d. Fix issues before proceeding:**

- If any network request is wrong (missing `$select`, client-side filtering, wrong payload), fix the service implementation BEFORE moving to Phase 6
- Re-test after fixes to confirm the fix worked
- Iterate until ALL network requests are clean

### Dataverse Reminders

| Gotcha | Fix |
| --- | --- |
| Sending `ownerid`/`createdon`/`statecode` | Strip all system-managed fields |
| Sending primary key on create | Don't include it |
| Boolean as 0/1 | `value as any` for writes, `!!value` for reads |
| Missing `select` | Always specify needed columns only |

Read `resources/dataverse-crud-patterns.md` for complete patterns.

### ✅ Gate

- [ ] All `pac code add-data-source` succeeded — generated files exist and compile
- [ ] Real service implementations for every entity
- [ ] All entities swapped in registry (no in-memory services remain unless intentional)
- [ ] **Sample data exists in Dataverse** for every entity (including related records and edge cases)
- [ ] All CRUD works through `pac code run` dual-server (NOT just `npm run dev`)
- [ ] Creates/updates/deletes persist across browser refresh
- [ ] **Network traces inspected** — every OData request verified:
  - [ ] `$select` present on all GET requests (no full-table fetches)
  - [ ] `$filter` / `$orderby` / `$top` / `$skip` sent server-side (no client-side sort/filter on paged data)
  - [ ] All responses are 200/201/204 (no silent 4xx/5xx errors)
  - [ ] Create/update payloads contain no system-managed fields
  - [ ] No duplicate requests on page load
  - [ ] Response payloads are reasonably sized
- [ ] No console errors
- [ ] `npm run build` still passes
- [ ] **2 consecutive clean test passes** through dual-server with no new issues found

---

## Phase 6 — Build & Deploy

**Goal:** Validate, deploy via `pac code push`, and verify the live app.

### Preflight

- [ ] Phase 5 complete — all entities on real data, CRUD verified
- [ ] `pac auth` connected to target environment — `pac auth who`
- [ ] Code Apps enabled on the environment — `powerApps_AllowCodeApps` set via the [`power-platform-api`](../../power-platform-api/SKILL.md) skill (scripted `apply`, not a manual toggle)
- [ ] Solution name decided
- [ ] `base: './'` set in `vite.config.ts`

### Steps

1. **Pre-deployment validation:**
   - `npm run build` exits code 0
   - `npm run lint` exits code 0
   - `npm ls @microsoft/power-apps` shows at least `1.0.3`
   - `power.config.json` has valid `appId`
   - `vite.config.ts` contains `base: './'`
   - **Verify `dist/` folder** contains `index.html` and an `assets/` directory. If either is missing, the build silently failed or the Vite config is wrong — do NOT deploy.
   - `dist/index.html` uses relative paths (`./assets/...`)
   - No auth code, no `initialize()`, no system-managed fields in payloads

2. **Deploy to the solution:**

   ```bash
   pac code push --solutionName "YourSolutionUniqueName"
   ```

   **Always use `--solutionName`.** Without it, the Code App is created in the Default
   Solution and will NOT be included in solution exports/imports — breaking ALM and
   cross-environment deployments. Use the same solution that contains your tables,
   Custom APIs, and other components.

   > **Note:** `pac code push` works correctly in PAC CLI 2.4+. If you have an older
   > PAC CLI version, `npx power-apps push --solutionName "..."` is a fallback, but be
   > aware it manages its own MSAL token cache and may pick up stale tokens from other tenants.

3. **Post-deployment verification:**

   ```bash
   pac code list
   ```

   Then in browser:
   - Open <https://make.powerapps.com> → Apps → Play your app
   - No blank screen, no 404s, no JS errors (check DevTools Console + Network)
   - Test at least one full CRUD cycle
   - Verify styling and navigation

4. **Smoke test:**

   | Test | Expected |
   | --- | --- |
   | App loads | Main page renders |
   | Assets load | No 404s in Network tab |
   | Console clean | No JS errors |
   | CRUD works | Data persists across refresh |
   | Navigation | All routes accessible |
   | Context | `getContext()` returns valid user data |
   | Styling | Fluent UI theme applied |

### Rollback

1. **Version history** — Power Apps portal → app → version history → restore
2. **Git** — `git checkout <hash>` → `npm run build` → `pac code push`
3. **Solution rollback** — import a previous solution export

### ✅ Gate (Final)

- [ ] `pac code push --solutionName` succeeded
- [ ] App visible in make.powerapps.com → Apps
- [ ] **App is in the correct solution** — verify in make.powerapps.com → Solutions → [YourSolution] → the Code App appears as a component
- [ ] App loads — no blank screen, no 404s, no JS errors
- [ ] All CRUD works against real data
- [ ] Navigation and styling correct
- [ ] `getContext()` returns valid data
- [ ] README.md documents setup, dev, and deploy
- [ ] Workflow state updated — mark deployment phase complete in `.copilot/state/*.json`
- [ ] Version in UI footer matches `package.json` version
