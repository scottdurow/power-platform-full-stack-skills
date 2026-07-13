# Troubleshooting Guide — Power Apps Code Apps

## Contents

- [Quick Diagnostic Checklist](#quick-diagnostic-checklist)
- [Command Failure Handling](#command-failure-handling)
- [Local Development Issues](#local-development-issues)
- [Build Issues](#build-issues)
- [Deployment Issues](#deployment-issues)
- [Dataverse Data Issues](#dataverse-data-issues)
- [Common Anti-Patterns to Avoid](#common-anti-patterns-to-avoid)
Consolidated troubleshooting reference for all phases. Jump to the section matching your symptom.

---

## Quick Diagnostic Checklist

Run these checks first to rule out common issues:

```bash
# 1. SDK version
npm ls @microsoft/power-apps
# Must show at least 1.0.3, NOT 1.0.0

# 2. power.config.json exists
Test-Path power.config.json

# 3. Vite base path
Select-String "base:" vite.config.ts
# Must show base: './'

# 4. Build passes
npm run build
# Must exit code 0

# 5. Auth is connected (use `pac auth list` — NOT `pac auth check` which does not exist)
pac auth list

# 6. Environment is selected
pac env who
```

---

## Command Failure Handling

Apply these rules whenever a `pac` or `npm` command exits non-zero. Do NOT retry silently or proceed past a failure.

### `npm run build` Failures

| Error Type | Action |
|---|---|
| TS6133 (unused import) | Remove the unused import and retry once. |
| Other TypeScript error | Report the error with file and line number. **STOP.** Do not deploy. |
| Module not found | Run `npm install` in the project root and retry once. If it fails again, **STOP.** |
| Any other non-zero exit | Report the exact error output. **STOP.** |

**Example — build error the agent can fix:**
> "Build failed: `src/components/App.tsx(42,5): error TS2322: Type 'string' is not assignable to type 'number'.` I need to fix this before deploying. Working on it now."

**Example — build error requiring user input:**
> "Build failed with an error I cannot automatically fix: `[exact error text]`. Please review the error above and let me know how you'd like to proceed."

### `pac code add-data-source` Failures

| Condition | Action |
|---|---|
| Non-zero exit / error output | Report the exact error. **STOP.** Do not continue to the build step. |
| "connectionId not found" or empty `-c` | Ask the user to verify the connection exists and get a valid connection ID via `pac connection list`. |
| "environment not set" or missing envId | Run `pac env select --environment <id>` and retry once. |
| Node version rejected | Verify `node --version` is 22+. Suggest `nvm use 22` if the user has nvm. |

### `pac code push` / `npx power-apps push` Failures

| Condition | Action |
|---|---|
| Non-zero exit / error output | Report the exact error. **STOP.** |
| "does not allow this operation" | Enable `powerApps_AllowCodeApps` via the Power Platform API (`../power-platform-api/SKILL.md`), then retry. **STOP** until enabled. |
| Auth/401 error | Run `pac auth list` to check, then `pac auth create --deviceCode` if needed and retry once. |
| Network timeout | Ask the user to verify network connectivity and retry once. |
| `npx power-apps push` picks wrong tenant token | Switch to `pac code push` (PAC CLI 2.4+) which uses PAC CLI auth profiles. |
| macOS platform error | Try `dotnet tool run pac -- code push` as a fallback (.NET tool installation required). |

### `pac` CLI Version Issues

Run `pac --version` to check. Code Apps require PAC CLI **1.51.1+** (released December 2025).
If the version is older, the user must update:

- VS Code extension: Update "Power Platform Tools" from the Extensions marketplace
- .NET tool: `dotnet tool update --global Microsoft.PowerApps.CLI.Tool`

---

## Local Development Issues

### Port Conflicts

**Symptom:** "Port 5173 is already in use" or `pac code run` fails to start on 8081.

**Fix:**

```bash
# Find what's using the port
netstat -ano | findstr :5173

# Use alternative ports
vite --port 5174
pac code run --port 8082 --appUrl http://localhost:5174
```

### `pac code run` Fails with "does not allow this operation"

**Cause:** The `powerApps_AllowCodeApps` environment setting is not enabled.

**Fix:** Enable it programmatically (no manual admin-center click) — see
`resources/overview.md` → *Administrator Configuration*, which owns the
[`power-platform-api`](../power-platform-api/SKILL.md) one-liner, the one-time
app-registration prerequisite, and the fallbacks.

**Workaround:** Develop against in-memory data only (Phase 4) until it is enabled.

### Browser Blocks Local Network Access (Chrome/Edge Dec 2025+)

**Symptom:** `pac code run` page loads but API calls fail. Console shows "Access to fetch blocked by Private Network Access".

**Cause:** Chromium browsers enforce Private Network Access (PNA) checks.

**Fix:**

1. Navigate to `chrome://flags/#block-insecure-private-network-requests`
2. Set to **Disabled**
3. Restart the browser

**Important:** Re-enable this flag after development. This is a security feature.

### HMR (Hot Module Replacement) Not Working

**Symptom:** File changes don't auto-refresh in the browser.

**Cause:** You're opening `localhost:8081` (pac code run) instead of `localhost:5173` (Vite) for HMR.

**Fix:**

- For HMR: open `localhost:5173` directly (no Power Platform context)
- For full context: open `localhost:8081` but expect manual refresh

### `getContext()` Returns Undefined / Errors

**Symptom:** `getContext()` throws or returns incomplete data on Vite dev server (port 5173).

**Cause:** Power Apps host context is only available through `pac code run` (port 8081).

**Fix:**

- Open through `pac code run` URL (8081) for full context
- Or use the `ioc-development-pattern` skill to bypass `getContext()` during early development

### Data Source Calls Fail Locally

**Symptom:** `ServiceName.getAll()` throws network errors or 401.

**Cause:** Generated service calls require the Power Platform proxy (pac code run) for auth.

**Fix:** Use in-memory services during UI development. Switch to real services only when testing through `pac code run`.

---

## Build Issues

### TypeScript Errors After `pac code add-data-source`

**Symptom:** Generated files in `generated/` have type errors or imports fail.

**Fix:**

```bash
npm install                                    # Pick up new dependencies
npx tsc --noEmit                              # Verify types compile
```

If still broken:

```bash
Remove-Item -Recurse generated/               # Delete generated files
pac code add-data-source -a dataverse -t <name>  # Re-generate
```

### `npm run build` Fails with Type Errors

**Symptom:** TypeScript compilation errors in your code.

**Fix:** Read the error messages carefully. Common causes:

- Importing from wrong path (use relative paths to `generated/`)
- Missing type assertions for booleans (`as any`)
- Trying to assign to read-only properties
- Missing null checks on optional fields

### ESLint Errors

**Symptom:** `npm run lint` reports violations.

**Fix:** Address each violation. Common ones:

- Unused variables — remove or prefix with `_`
- Missing dependencies in `useEffect` — add to dependency array or suppress
- Any type assertions — add proper types or `// eslint-disable-next-line`

---

## Deployment Issues

### Blank Screen After Deployment

**Symptom:** App works locally but shows blank screen when deployed.

**Cause:** Missing `base: './'` in `vite.config.ts`.

**Fix:**

```typescript
export default defineConfig({
  plugins: [react(), powerApps()],
  base: './',   // ← CRITICAL
});
```

Rebuild and redeploy: `npm run build && pac code push`

### 404 Errors for Assets

**Symptom:** `GET .../assets/index-xxx.js net::ERR_ABORTED 404`

**Cause:** Absolute asset paths. Same root cause as blank screen.

**Fix:** Same — ensure `base: './'` is set, rebuild, redeploy.

### MIME Type Errors

**Symptom:** `Refused to apply style ... MIME type ('application/json')`

**Cause:** Asset returns 404 (error page has JSON MIME type).

**Fix:** Same — `base: './'`, rebuild, redeploy.

### `pac code push` Fails — Authentication

**Symptom:** Auth error during push.

**Fix:**

```bash
pac auth clear
pac auth create --deviceCode
pac env select --environment <environment-id>
pac code push
```

> **Tip:** If `pac code push` picks up a stale token, `pac auth clear` resets all profiles.
> The `npx power-apps push` alternative manages its own MSAL token cache separately from
> PAC CLI — this can cause cross-tenant token confusion. Prefer `pac code push` (PAC CLI 2.4+).

### `pac code push` Fails (General / macOS)

**Symptom:** `pac code push` fails unexpectedly.

**Fix:** Verify PAC CLI version is 2.4+ (`pac --version`). If on an older version,
use `npx power-apps push` as a fallback:

```bash
npx power-apps push
```

Or install globally:

```bash
npm install -g @microsoft/power-apps-cli
power-apps push
```

### `pac code push` Fails — Code Apps Not Enabled

**Symptom:** "does not allow this operation for this Code app"

**Fix:** Enable `powerApps_AllowCodeApps` via the Power Platform API (see "Local Development Issues" above, or `../power-platform-api/SKILL.md`). This must be resolved before deployment can proceed.

### Upload Size Limit Exceeded

**Symptom:** Push fails due to bundle size.

**Fix:**

1. Check bundle size: `Get-ChildItem dist/assets/ | Select-Object Name, Length`
2. Remove unused dependencies
3. Consider code splitting (dynamic imports)
4. Compress assets

---

## Dataverse Data Issues

### System-Managed Field Error

**Symptom:** `PrimitiveValue node with non-null value... 'ownerid'`

**Cause:** Create/update payload includes system-managed fields.

**Fix:** Strip these fields from ALL payloads:

- `ownerid`, `owneridtype`, `owninguser`, `owningteam`, `owningbusinessunit`
- `statecode`, `statuscode`
- `createdon`, `modifiedon`, `createdby`, `modifiedby`
- `versionnumber`
- Primary key on CREATE (e.g., `accountid`, `contactid`)

### Boolean Field Error

**Symptom:** `Cannot convert literal '1' to expected type 'Edm.Boolean'`

**Cause:** Sending numeric value (0/1) instead of boolean.

**Fix:**

```typescript
// Writing
updates.booleanField = value as any;

// Reading
const isActive = !!record.booleanField;
```

### Formatted Values Not Showing

**Symptom:** Choice fields show numeric values instead of labels.

**Cause:** OData returns labels in a separate formatted value property.

**Fix:** Access via formatted value annotation:

```typescript
const statusLabel = record["statuscode@OData.Community.Display.V1.FormattedValue"];
```

Read `resources/dataverse-crud-patterns.md` for complete patterns.

### Missing Data / Empty Results

**Symptom:** `getAll()` returns empty array when records exist.

**Causes & Fixes:**

- **Wrong table name** — check `pac code add-data-source -t` matches the logical name
- **Security roles** — user may not have read access to the table
- **Filter too restrictive** — simplify or remove the `$filter` parameter
- **Wrong environment** — check `pac env who` matches where the data lives

---

## Common Anti-Patterns to Avoid

| Anti-Pattern | Why It's Wrong | Correct Approach |
|---|---|---|
| Writing MSAL.js auth code | Host manages auth | Remove all auth code |
| Calling `initialize()` | Removed in SDK v1.0 | Just call `getContext()` directly |
| Using `Xrm.WebApi` | That's PCF/web resource API | Use generated service classes |
| Using `context.webAPI` | That's PCF API | Use generated service classes |
| Sending `ownerid` in payloads | System-managed field | Strip from all payloads |
| Hardcoding environment URLs | Breaks across environments | Use SDK context and generated services |
| Skipping in-memory phase | Loses testability, slow iteration | Always build with in-memory first |
| Using FetchXML | Not supported in Code Apps | Use OData `$filter` syntax |
| Using `pac code push` to debug | 30-45s deploy cycle per change, caching issues | Use dual-server (`vite :5173` + `pac code run :8081`) for ~1s HMR |
