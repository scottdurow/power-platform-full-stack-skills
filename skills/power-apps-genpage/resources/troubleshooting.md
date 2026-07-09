# Troubleshooting

Common issues when building and deploying generative pages.

---

## User Wants to Create a New Model-Driven App

This skill creates **pages within existing** model-driven apps — it cannot create a new app. If the user asks to create a new model-driven app:

- Direct them to [Power Apps maker portal](https://make.powerapps.com): **New App → Start with Design → Blank page with Navigation**
- Once the app exists, use this skill to add pages to it

---

## PAC CLI Not Found or Outdated

- Install: `dotnet tool install --global Microsoft.PowerApps.CLI.Tool`
- Update: `dotnet tool update --global Microsoft.PowerApps.CLI.Tool`
- Verify: `pac help` (version must be >= 2.3.1)

---

## Authentication Fails

- Run `pac auth create --deviceCode --environment <url>` and complete sign-in
- Verify with `pac auth list` — look for `*` on the active profile
- Check network connectivity to the Dataverse environment
- If token expired, run `pac auth create --deviceCode` again to refresh

---

## Schema Generation Fails

- Verify entity names are logical names (singular, lowercase: `"account"` not `"Account"`)
- Check authentication: `pac auth list`
- Try one entity at a time to isolate the issue
- Ensure the entities exist in your environment
- Check for typos in entity logical names

---

## Page Upload Fails

- Verify app-id: run `pac model list` to get the correct GUID
- Ensure `--name` is provided for new pages
- Check `.tsx` file exists and has no syntax errors
- Verify `--data-sources` matches entities used in code
- Ensure schema was generated for entity-based pages
- If updating, ensure `--page-id` is correct (get from `pac model genpage list`)

---

## Page Not Appearing in App

- Verify `--add-to-sitemap` was used for new pages
- Refresh the browser / clear cache
- Check user permissions in Power Apps
- Verify the app-id is correct for the target app

---

## RuntimeTypes Issues

- Generate schema BEFORE uploading: `pac model genpage generate-types --data-sources "entity1" --output-file RuntimeTypes.ts`
- Keep `RuntimeTypes.ts` in the same directory as the `.tsx` file
- Regenerate schema if Dataverse metadata has changed
- If column names don't match, re-run `generate-types` — never guess column names

---

## Page Renders Twice / Flickers / Flashes on Load

**Symptom**: The page visibly paints twice — a flash of unstyled or blank content, a flash of the empty state before rows appear, or a spinner that appears after a blank frame. Often called the "dual rendering" issue.

**Root causes and fixes** (see `resources/rules-reference.md` → **Preventing Double-Render Flicker** for full code):

- **Nested `FluentProvider`** — the host already provides one at root; a second mounts the styling context twice (paints unstyled, then styled). Remove it. For dark mode, use the two-div `themeToVars` pattern.
- **Both `style={themeToVars(...)}` and `className={styles.root}` on the same div** — causes a CSS-variable self-reference flicker. Split into an outer div (sets the vars) and an inner div (reads them via the class).
- **Multiple `setState` calls in an async fetch** — React 17 doesn't batch these, so each one re-renders and you flash the empty state. Use one state object and a single `setData({ records, loading, error })` call.
- **Copying `pageInput` into `useState` or gating render behind `setTimeout`/`ready` flags** — read `pageInput` synchronously from props, early-return on missing input, and initialize `loading: true` on frame 0.
- **No `window` cache** — the host re-evaluates the module on every navigation, so return visits re-fetch and re-flash the spinner. Cache on `window.__pp<Entity>Cache` and pre-warm initial state from it.

---

## Playwright Browser Verification Issues

- "Target page, context or browser has been closed" → retry the navigation
- "Ref not found" → take a fresh `browser_snapshot` before clicking any element
- Sign-in page appears → user must sign in manually first
- Page renders blank → wait longer with `browser_wait_for`; genux pages can take several seconds
- Browser not found → ensure Edge or Chrome is installed

---

## Windows Path Issues

When running PAC CLI commands in bash on Windows, always use forward slashes in file paths:

- **BAD:** `D:\temp\RuntimeTypes.ts` (backslashes consumed as escape sequences)
- **GOOD:** `D:/temp/RuntimeTypes.ts`

---

## PAC CLI `genpage upload` Transpiler Hangs

**Symptom**: `pac model genpage upload` gets stuck at "Transpiling TypeScript to JavaScript..." indefinitely.

**Root Cause**: PAC CLI internally runs `npx -p typescript@5.3.2 tsc <file> --target ES5 ...`. If TypeScript 5.3.2 isn't cached locally, `npx` downloads it. Multiple failed/killed upload attempts leave zombie `node.exe` processes all competing to download the same package, causing deadlock.

**Diagnosis**:

```powershell
Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" | Select-Object ProcessId, CommandLine | Format-List
```

Look for multiple `npx -p typescript@5.3.2 tsc` processes.

**Fix**:

1. Kill all zombie node processes:

   ```powershell
   Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
   ```

2. Pre-cache TypeScript before retrying:

   ```powershell
   npx -p typescript@5.3.2 tsc --version
   ```

3. Then retry the upload.

**Prevention**: Before the first `genpage upload` in a session, run `npx -p typescript@5.3.2 tsc --version` to ensure the package is cached. Never kill a transpiling upload mid-flight without also killing the spawned `node.exe` process.

---

## D3.js vs Pure React SVG

- D3 imperative DOM manipulation (`d3.select`, `.append`, `.on`) works but adds complexity
- Pure React SVG (declarative `<rect>`, `<text>` elements in JSX) transpiles identically and avoids `d3.select(this)` pitfalls
- For heatmaps/simple charts, prefer React SVG over D3 — fewer dependencies, same output
- Fluent UI `<Tooltip>` wrapping SVG `<rect>` elements works for hover tooltips without D3 event handlers

---

## File Size and Transpiler

- Largest working sample is 327 lines; successful deploys have been up to 279 lines
- The transpiler doesn't have an inherent file-size limit — hangs are caused by the zombie process deadlock (see above)
- Still, compact code is preferable since it uploads/processes faster

---

## General Genpage Deploy Checklist

1. Verify auth: `pac auth list` (look for `*`)
2. Pre-cache TypeScript: `npx -p typescript@5.3.2 tsc --version`
3. Check for zombie processes: `Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"`
4. Kill any stale `npx tsc` processes before deploying
5. Deploy with `--add-to-sitemap` for new pages
6. Use foreground execution with timeout for visibility
