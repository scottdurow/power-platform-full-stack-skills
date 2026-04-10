````markdown
# Deployment, Validation & ALM Guide for Code Apps

## Contents

- [Pre-Deployment Validation Checklist](#pre-deployment-validation-checklist)
- [Deployment Workflow](#deployment-workflow)
- [Common Deployment Issues](#common-deployment-issues)
- [Rollback Strategies](#rollback-strategies)
- [ALM: Dev → Test → Production](#alm-dev--test--production)
- [CI/CD Integration](#cicd-integration)
- [Dual-Server Development Setup](#dual-server-development-setup)
Comprehensive guide for deploying Power Apps Code Apps to Power Platform, including pre-deployment
validation, deployment workflow, troubleshooting, rollback strategies, and CI/CD integration.

---

## Pre-Deployment Validation Checklist

Run ALL of these checks before every deployment. Fixing issues before deployment is far cheaper
than debugging 404s and blank screens in production.

### 1. Package.json Scripts

```bash
cat package.json | grep -A 7 '"scripts"'
```

Required scripts:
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

- `dev` uses concurrently for dual-server
- `dev:vite` runs on port **5173**
- `dev:pac` runs on port **8081** and points `appUrl` at Vite on 5173
- `build` includes TypeScript compilation before Vite build

### 2. Port Configuration

- Vite dev server: **5173**
- pac code run: **8081**
- `appUrl` in `dev:pac` script: **http://localhost:5173**
- `appUrl` in `power.config.json`: **http://localhost:5173**

These must not conflict and must reference each other correctly.

### 3. Dependencies

```bash
ls node_modules/@microsoft/power-apps
ls node_modules/concurrently
ls node_modules/vite
```

Required: `@microsoft/power-apps` (1.0.3 or later), `concurrently`, `react`, `typescript`, `vite`
Recommended: `@tanstack/react-query`, `@fluentui/react-components`

### 4. Power Platform Configuration

```bash
cat power.config.json
```

Must have: `displayName`, `appUrl` (matching Vite port), `buildPath` set to `"dist"`, valid JSON.

### 5. Vite Configuration — CRITICAL

```bash
cat vite.config.ts | grep "base:"
```

Must contain `base: './'`. Without it, deployed apps show blank screen with 404 errors for assets.

**Why:** Power Apps serves files from a nested path. Absolute paths (`/assets/index.js`) resolve to the wrong location. Relative paths (`./assets/index.js`) resolve correctly from wherever the app is served.

### 6. Project Structure

```
Required:
├── src/
│   ├── App.tsx
│   └── main.tsx
├── package.json
├── power.config.json
├── vite.config.ts
├── tsconfig.json
└── node_modules/
```

### 7. TypeScript Compilation

```bash
npm run build
```

Must exit with code 0 — no type errors.

### 8. ESLint Compliance

```bash
npm run lint
```

Must exit with code 0 — no lint errors.

---

## Deployment Workflow

### Phase 1: Validate

Run the 8-step checklist above. Stop if ANY critical check fails.

### Phase 2: Build

```bash
npm run build
```

Verify output:
- `dist/` folder created
- `dist/index.html` exists
- `dist/assets/` contains JS and CSS files
- Asset paths are relative:

```bash
cat dist/index.html | grep -E 'src=|href='
# ✅ Good: src="./assets/index-abc123.js"
# ❌ Bad:  src="/assets/index-abc123.js"
```

### Phase 3: Authenticate

```bash
pac auth list
```

If not authenticated:
```bash
pac auth create --deviceCode
pac env select --environment <environment-id>
```

### Phase 4: Deploy

```bash
# Deploy to solution (REQUIRED — always use --solutionName)
pac code push --solutionName "MySolution"
```

**Always use `--solutionName`.** Without it, the Code App lands in the Default
Solution and will NOT be included in solution exports — breaking ALM.

> **Note:** `pac code push` works correctly in PAC CLI 2.4+. It uses the PAC CLI auth
> profile set via `pac auth create` / `pac env select`, avoiding the MSAL token cache
> issues that can affect `npx power-apps push` across multiple tenants. If you have an
> older PAC CLI, `npx power-apps push --solutionName "MySolution"` is a fallback.

### Phase 5: Verify

```bash
pac code list
```

Then manually verify:
1. Open https://make.powerapps.com
2. Navigate to Apps
3. Find and play your app
4. Check that the app loads (no blank screen)
5. Open DevTools (F12) → Console — no 404 errors
6. Verify CSS styles applied, JavaScript executes, data operations work

---

## Common Deployment Issues

### Blank Screen After Deployment

**Symptom:** App works locally but shows blank screen when deployed.
**Cause:** Missing `base: './'` in `vite.config.ts`.
**Fix:**
```typescript
export default defineConfig({
  plugins: [react()],
  base: './',   // ← Add this
  build: { outDir: 'dist', assetsDir: 'assets' },
});
```
Rebuild and redeploy: `npm run build && pac code push`

### 404 Errors for Assets

**Symptom:** `GET .../assets/index-xxx.js net::ERR_ABORTED 404`
**Cause:** Same as blank screen — absolute asset paths.
**Fix:** Same as above.

### MIME Type Errors

**Symptom:** `Refused to apply style ... MIME type ('application/json')`
**Cause:** Asset file returns 404 (error page has JSON MIME type).
**Fix:** Same — ensure `base: './'` is set.

### System-Managed Field Error (Dataverse)

**Symptom:** `PrimitiveValue node with non-null value... 'ownerid'`
**Cause:** Service layer is sending system-managed fields in create/update payloads.
**Fix:** Remove these fields from payloads: `ownerid`, `owneridtype`, `owninguser`, `owningteam`, `statecode`, `statuscode`, `createdon`, `modifiedon`, `createdby`, `modifiedby`, `versionnumber`, and the primary key on CREATE.

### Boolean Field Error (Dataverse)

**Symptom:** `Cannot convert literal '1' to expected type 'Edm.Boolean'`
**Cause:** Sending numeric value (0/1) instead of boolean for two-option fields.
**Fix:** Use `as any` type assertion:
```typescript
updates.booleanField = value as any;
```

### Authentication Required

```bash
pac auth clear
pac auth create --deviceCode
pac env select --environment <environment-id>
pac code push
```

### Upload Size Limit Exceeded

1. Check bundle size: `ls -lh dist/assets/`
2. Remove unused dependencies
3. Consider code splitting
4. Compress assets

---

## Rollback Strategies

### Option 1: Restore Previous Version in Portal

1. Open Power Apps portal → find your app
2. Navigate to version history
3. Restore previous version

### Option 2: Redeploy Previous Git Commit

```bash
git checkout <previous-commit-hash>
npm run build
pac code push
```

### Option 3: Solution-Level Rollback

1. Import a previous solution export to restore the environment

---

## ALM: Dev → Test → Production

### Recommended Pattern

```bash
# Deploy to Dev
pac env select --environment <dev-environment-id>
pac code push --solutionName "MyApp-Dev"

# Export solution
pac solution export --path ./solution.zip --name "MyApp-Dev"

# Import to Test
pac env select --environment <test-environment-id>
pac solution import --path ./solution.zip

# Test thoroughly, then promote to Prod
pac env select --environment <prod-environment-id>
pac solution import --path ./solution.zip
```

### Connection References

Use connection references so connections can be reconfigured per environment without code changes:

```bash
pac code add-data-source -a <api-id> -cr <connection-reference-logical-name> -s <solution-id>
```

---

## CI/CD Integration

### GitHub Actions

```yaml
name: Deploy Code App
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run build
      - run: npm run lint
      - name: Deploy to Power Platform
        run: |
          pac auth create --environment ${{ secrets.ENVIRONMENT_ID }}
          pac code push
```

### Azure DevOps

```yaml
trigger:
  branches:
    include:
      - main

pool:
  vmImage: 'ubuntu-latest'

steps:
  - task: NodeTool@0
    inputs:
      versionSpec: '20.x'
  - script: npm ci
  - script: npm run build
  - script: npm run lint
  - script: |
      pac auth create
      pac code push
    displayName: 'Deploy Code App'
```

---

## Dual-Server Development Setup

Code Apps use two servers during development:

1. **Vite dev server** (port 5173) — serves your React app with HMR
2. **pac code run** (port 8081) — provides the Power Platform host context, authentication, and data proxy

The `concurrently` package runs both simultaneously:

```bash
npm install --save-dev concurrently
```

```json
{
  "dev": "concurrently \"npm:dev:vite\" \"npm:dev:pac\"",
  "dev:vite": "vite --port 5173",
  "dev:pac": "pac code run --port 8081 --appUrl http://localhost:5173"
}
```

**Use the pac code run URL** during development — this is the "Local Play" URL that provides the full Power Platform context.

### Why Not Just Use Vite Directly?

The dual-server approach lets you run under the Power Apps URL with Dataverse auth
while still loading from localhost with hot reload. The Vite dev server (5173) has
no Power Platform context — no Dataverse auth, no `getContext()`, no user identity.
The pac code run URL (8081) wraps your Vite app inside the Power Apps player, giving
you the full platform context while Vite handles hot module replacement.

**Always test via the pac code run URL (8081), not raw Vite (5173)**, unless you are
testing purely visual layout with no platform dependencies.

### JS Caching Warning

Power Apps player aggressively caches JavaScript bundles. After `pac code push`,
you may need multiple push cycles or hard-refresh (Ctrl+Shift+R) to see updated code
in the deployed app. During local dev with dual-server, Vite's HMR avoids this issue.
````
