# Phase 3 — Build, deploy & iterate on the widget

> **Reference for:** The [`power-apps-declarative-agent`](../SKILL.md) skill.
>
> **What this covers:** Everything about the widget HTML — how to generate it from scratch, the MCP Apps SDK API, visual design defaults, dark-mode and fullscreen patterns, the full wire protocols for the built-in MCP tools (`view_data` / `load_data` / `edit_record` / `create_record` / `_save_record` / `app.sendMessage`), the Dataverse PATCH deploy pipeline, Playwright workarounds for the nested cross-origin iframe, and how M365 Copilot's aggressive widget caching interacts with iteration. This is the heaviest phase in the skill — accept the length: when you're in Phase 3, this is the only file you need open.

---

## Table of contents

1. [When you're in Phase 3](#when-youre-in-phase-3)
2. [Widget generation workflow](#widget-generation-workflow)
3. [Test the widget locally before deploying](#test-the-widget-locally-before-deploying)
4. [HTML starter template](#html-starter-template)
5. [The MCP Apps `App` class API](#the-mcp-apps-app-class-api)
6. [Loading CDN libraries (UMD collision)](#loading-cdn-libraries-umd-collision)
7. [Security & accessibility](#security--accessibility)
8. [Data type safety](#data-type-safety)
9. [Visual design defaults](#visual-design-defaults)
10. [Widget development patterns](#widget-development-patterns)
11. [Tool landscape — `callServerTool` vs `sendMessage`](#tool-landscape--callservertool-vs-sendmessage)
12. [`view_data` — first page + FetchXml extraction](#view_data--first-page--fetchxml-extraction)
13. [`load_data` — subsequent pages & custom FetchXml](#load_data--subsequent-pages--custom-fetchxml)
14. [`edit_record` — server-validated metadata for UPDATE](#edit_record--server-validated-metadata-for-update)
15. [`create_record` — server-validated metadata for CREATE](#create_record--server-validated-metadata-for-create)
16. [`_save_record` — commit CREATE or UPDATE](#_save_record--commit-create-or-update)
17. [`app.sendMessage` — delegate to the agent](#appsendmessage--delegate-to-the-agent)
18. [`get_row_summary` — not viable programmatically](#get_row_summary--not-viable-programmatically)
19. [`search_lookup_data` — HITL lookup autocomplete (internal)](#search_lookup_data--hitl-lookup-autocomplete-internal)
20. [Deploying widget HTML — Dataverse PATCH](#deploying-widget-html--dataverse-patch)
21. [Playwright workarounds for nested widget iframes](#playwright-workarounds-for-nested-widget-iframes)
22. [Widget cache behavior — full rules](#widget-cache-behavior--full-rules)
23. [M365 Copilot "Show Inline" button](#m365-copilot-show-inline-button)
24. [Phase 3 troubleshooting](#phase-3-troubleshooting)

---

## When you're in Phase 3

The prompt body ([Phase 1](phase-1-prompt.md)) decides the JSON shape `sc.*` that comes back to the widget. The KS pill ([Phase 2](phase-2-grounding.md)) decides what data is in that JSON. Phase 3 is where you turn that JSON into pixels — a card, a grid, a map, a dashboard — that renders inside an M365 Copilot chat conversation.

You're in Phase 3 when:

- You're creating the very first widget for a new MCP tool
- You're changing what the widget displays (a new column, a chart instead of a table, a colour change)
- You're adding HITL flows so the widget can write back to Dataverse (`edit_record` → `_save_record`)
- You're adding `view_data` / `load_data` paging to a widget grid
- You're debugging "widget shows wrong data", "click handler doesn't fire", "dark mode looks broken"

You are NOT in Phase 3 when:

- You're changing the natural-language prompt → [Phase 1](phase-1-prompt.md)
- You're changing which Dataverse table the tool reads → [Phase 2](phase-2-grounding.md)
- You're changing the declarative agent's manifest so M365 routes to the tool → [Phase 4](phase-4-publish.md)

---

## Widget generation workflow

A widget is a card in a conversation, not a standalone app. Keep these principles in mind:

- **The conversation is the input.** The user already typed their request in chat. The tool processed it. The widget shows the result visually. Do NOT add search bars or text inputs that duplicate what the user said in chat.
- **The LLM text response is the explanation.** The model's text below the widget provides the detailed list/explanation. The widget provides the VISUAL (maps, charts, images, interactive elements) that text alone can't deliver. Don't re-list what the LLM text already covers.
- **Compact by default.** Focus on visual value. If the tool returns a list of items, consider whether a map, chart, or card layout is more valuable than re-listing text.
- **One view.** No tabs, page navigation, or back buttons. If the user wants something different, they ask in the chat.
- **Pick the right visual for the data.** Maps for coordinates. Charts for numeric/trend data. Cards for structured records. Tables for comparisons. Timelines for events. Don't default to any one visual type.

### Before you generate — what you need from the user

1. **A description** of the visual they want ("display as a chart", "show a comparison table", "show these on a map").
2. **The tool's test output** — the actual JSON from testing their tool. The tool's output must be set to JSON. They can paste it directly.

If the user hasn't provided the tool's test output or a schema, you MUST ask before generating. **Do NOT guess the data shape** — a guessed schema will produce a widget that breaks the moment the real tool fires. Ask:

> To generate a widget that works with your tool, I need to see the data it returns. Could you test your tool and paste the JSON output here? Your tool's output must be set to JSON.

If the user also provides a tool name, wire up `callServerTool` so the widget can call the tool interactively (e.g. refresh buttons, click-to-load-more). If no tool name is given, render the data read-only.

### Generation steps

1. Look at the tool's test output to understand the data shape.
2. When reading numeric, boolean, or optional fields, use the type-safe checks in [Data type safety](#data-type-safety). Do not assume runtime types match the sample.
3. Choose the visual that best represents the data (see principles above).
4. Generate a single, self-contained HTML file from the [template](#html-starter-template).
5. Write the file to a descriptive name like `./project-workbench-widget.html` or `./flight-status.html` (NOT a generic `mcp-app-widget.html`).
6. Test it **locally** against sample JSON before deploying — see [Test the widget locally before deploying](#test-the-widget-locally-before-deploying).
7. Deploy via [`scripts/deploy-widget.ps1`](../scripts/deploy-widget.ps1) (see [Deploying widget HTML — Dataverse PATCH](#deploying-widget-html--dataverse-patch)).
8. Let the user know they can iterate by asking for changes in chat (e.g. "make the map bigger", "add a chart").

### Refinement workflow

When the user asks to change an existing widget ("make it more colorful", "add a chart", "make the map bigger"):

1. Read the existing HTML file.
2. Make ONLY the requested change.
3. Do NOT restructure the widget, add new features, or remove functionality unless asked.
4. Write the updated file.
5. Run it through the local test harness (see below) — much faster than a full deploy round-trip for visual / layout changes.
6. Deploy via [`scripts/deploy-widget.ps1`](../scripts/deploy-widget.ps1) (see [Deploying widget HTML — Dataverse PATCH](#deploying-widget-html--dataverse-patch)).
7. **Start a fresh chat conversation** to see the change in M365 — see [cache rules](#widget-cache-behavior--full-rules).

---

## Test the widget locally before deploying

Every PATCH-to-M365 cycle costs: a Dataverse round-trip, a new chat conversation in M365 to bust the iframe cache, and several seconds of waiting for the agent to pick the tool. Doing that for every CSS tweak is a waste — test against sample JSON locally first.

### What the harness does

[`scripts/test-widget.ps1`](../scripts/test-widget.ps1) launches `scripts/test-harness.html` via `npx http-server` and loads your widget's `tool.html` with a mock of the MCP Apps `App` SDK. The mock fires `app.ontoolresult` with whatever JSON you put in `<widget>/test-data/*.json`, so the widget renders exactly as it would in M365 — minus the network round-trip and minus the cache.

### Layout the harness expects

```
<your widgets directory>/
  └─ <widget-name>/
       ├─ tool.html                ← the widget itself
       └─ test-data/
            ├─ default.json        ← happy-path scorecard
            ├─ empty.json          ← empty-result fallback shape
            └─ <scenario>.json     ← additional scenarios as needed
```

The `test-data/*.json` files are sample tool outputs — paste the JSON the user gave you in step 2 of generation. Use `default.json` for the happy path; add `empty.json` matching the prompt's [empty-result fallback](phase-1-prompt.md#required-paragraph-structure) so the widget's "no data" rendering can be verified.

### Running it

```powershell
pwsh ./scripts/test-widget.ps1 -Widget <widget-name> -WidgetsDir <path> -Port 8080
```

- `-Widget` — folder name under `-WidgetsDir`. Required.
- `-WidgetsDir` — root folder containing widget folders. Defaults to the project's `customtools/`. Use whatever your project structure is.
- `-Port` — local port for `http-server`. Default 8080.

Opens a browser to the harness, which lets you pick the scenario (`default`, `empty`, …) from a dropdown and re-renders the widget against that JSON. Edits to the widget HTML hot-reload on browser refresh.

### What the harness covers vs what it can't

| Test concern | Local harness | M365 only |
|---|:---:|:---:|
| Visual layout, theming, dark mode | ✅ | |
| Empty / partial scorecard rendering | ✅ | |
| `ontoolresult` parsing (including the [`content[0].text` fallback](#receiving-tool-data)) | ✅ | |
| Click handlers, hover state, in-widget JS logic | ✅ | |
| Mocked `app.callServerTool` calls (returns whatever your harness mock returns) | ✅ | |
| Real `view_data` / `load_data` / `edit_record` / `_save_record` against Dataverse | | ✅ |
| `app.sendMessage` → agent re-invocation | | ✅ |
| HITL chat-side forms rendered by the platform | | ✅ |
| M365's actual iframe environment (Permissions Policy, clipboard block, etc.) | | ✅ |

Use the harness for visual iteration and `ontoolresult` parsing; move to M365 once the widget renders correctly against `default.json` and `empty.json`.

---

## HTML starter template

All widget logic goes in a single `<script type="module">` block. Use the MCP Apps `App` class from the CDN.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://unpkg.com/@fluentui/web-components@beta/dist/web-components.min.js"></script>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: var(--fontFamilyBase, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
      font-size: 14px;
      line-height: 1.5;
      background: var(--colorNeutralBackground1, #fff);
      color: var(--colorNeutralForeground1, #242424);
      overflow-x: hidden;
    }
  </style>
</head>
<body>
  <div id="widget-root"></div>
  <script type="module">
    // IMPORTANT: App is a NAMED export — use { App } with curly braces
    // WRONG: import App from '...'  (default import — App will be undefined)
    // RIGHT: import { App } from '...'
    import { App } from 'https://cdn.jsdelivr.net/npm/@modelcontextprotocol/ext-apps/+esm';
    import { webLightTheme, webDarkTheme } from 'https://cdn.jsdelivr.net/npm/@fluentui/tokens/+esm';

    // --- Theme ---
    function applyTheme(theme) {
      const tokens = theme === 'dark' ? webDarkTheme : webLightTheme;
      const root = document.documentElement;
      for (const [token, value] of Object.entries(tokens)) {
        root.style.setProperty('--' + token, value);
      }
      root.dataset.theme = theme; // 'dark' or 'light' — used by hardcoded-colour overrides (see Widget development patterns §1)
      document.body.style.background = theme === 'dark'
        ? 'var(--colorNeutralBackground1, #292929)'
        : 'var(--colorNeutralBackground1, #fff)';
      document.body.style.color = theme === 'dark'
        ? 'var(--colorNeutralForeground1, #e0e0e0)'
        : 'var(--colorNeutralForeground1, #242424)';
    }

    // --- Your render functions go here ---
    function renderLoading() { /* spinner with contextual message */ }
    function renderData(data) { /* the actual widget */ }
    function renderError(message) { /* friendly error + Try again button */ }

    // --- Show loading immediately ---
    renderLoading();

    // --- MCP Apps setup ---
    const app = new App({ name: "widget", version: "1.0.0" });

    app.ontoolresult = (result) => {
      // IMPORTANT: tool data is ALWAYS in result.structuredContent
      // NOT result.data, NOT result itself, NOT result.content
      const data = result.structuredContent;
      if (data) {
        renderData(data);
      } else {
        renderError('No data received.');
      }
    };

    app.onhostcontextchanged = (ctx) => {
      if (ctx.theme) applyTheme(ctx.theme);
      if (ctx.displayMode) document.body.dataset.display = ctx.displayMode;
    };

    app.onteardown = () => ({});

    await app.connect();

    // Apply initial theme from host
    const hostCtx = app.getHostContext();
    if (hostCtx?.theme) applyTheme(hostCtx.theme);
  </script>
</body>
</html>
```

**Output rules:**

- Output a complete, self-contained HTML page starting with `<!DOCTYPE html>`.
- Write the HTML to a file. Don't paste it in chat.
- Tell the user the file path.
- Mention the iterative refinement workflow.
- Keep the file self-contained (all CSS inline, all JS in the module block, CDN imports for libraries).

---

## The MCP Apps `App` class API

The widget uses the `App` class from `@modelcontextprotocol/ext-apps` to communicate with the chat host.

### Importing `App`

`App` is a **named export**, not a default export. You must use curly braces:

```javascript
// CORRECT — named import with curly braces
import { App } from 'https://cdn.jsdelivr.net/npm/@modelcontextprotocol/ext-apps/+esm';

// WRONG — default import, App will be undefined and "App is not a constructor" at runtime
import App from 'https://cdn.jsdelivr.net/npm/@modelcontextprotocol/ext-apps/+esm';
```

### Receiving tool data

Set `app.ontoolresult` BEFORE calling `app.connect()`. When the host delivers the tool result, the callback fires with a `result` object. The data you need is **always** at `result.structuredContent`:

```javascript
app.ontoolresult = (result) => {
  const data = result.structuredContent; // <-- YOUR DATA IS HERE
  // NOT result.data (wrong), NOT result itself (wrong), NOT result.content (wrong)
};
```

> **AI Builder prompt-backed tools exception:** AI Builder prompt-backed MCP tools DO NOT fill `result.structuredContent` because they don't declare an `outputSchema`. They return the JSON as a string in `result.content[0].text`. If your tool is AI-Builder-prompt-backed, fall back to parsing `result.content[].text` (strip optional ```json fences before `JSON.parse`). Without this fallback the widget silently renders an empty state even though the agent's text answer is correct.

### Theme & display mode

Set `app.onhostcontextchanged` BEFORE calling `app.connect()`. The callback receives partial context updates from the host:

- `ctx.theme` is `'light'` or `'dark'`
- `ctx.displayMode` is `'inline'` or `'fullscreen'`
- Updates can be partial — you may receive just `{ displayMode: 'fullscreen' }` without theme

After `app.connect()`, call `app.getHostContext()` for the initial theme.

### Calling tools interactively (`callServerTool`)

For user-initiated actions (buttons, interactive controls) that don't need to render UI in chat:

```javascript
const result = await app.callServerTool({ name: 'tool_name', arguments: { key: 'value' } });
// Check result.isError for failures
// result.structuredContent contains the response data
```

See [Tool landscape](#tool-landscape--callservertool-vs-sendmessage) for when this is the wrong choice and you need `app.sendMessage` instead.

### Lifecycle

All event handlers (`ontoolresult`, `onhostcontextchanged`, `onteardown`) MUST be registered BEFORE calling `app.connect()`.

```javascript
const app = new App({ name: "widget", version: "1.0.0" });
app.ontoolresult = (result) => { renderData(result.structuredContent); };
app.onhostcontextchanged = (ctx) => { if (ctx.theme) applyTheme(ctx.theme); };
app.onteardown = () => ({});
await app.connect();
```

### Fluent UI Web Components v3

Load via: `<script src="https://unpkg.com/@fluentui/web-components@beta/dist/web-components.min.js"></script>`

Available components (use these instead of plain HTML equivalents):

- `<fluent-card>` — container with elevation
- `<fluent-button appearance="primary|outline|subtle">` — buttons
- `<fluent-text-input>` — single-line input
- `<fluent-textarea>` — multi-line input
- `<fluent-dropdown>` with `<fluent-listbox>` and `<fluent-option>` — dropdowns
- `<fluent-checkbox>` — checkbox
- `<fluent-spinner>` — loading indicator
- `<fluent-divider>` — separator
- `<fluent-badge appearance="filled|outline">` — status badges
- `<fluent-switch>` — toggle switch
- `<fluent-tooltip>` — tooltip

---

## Loading CDN libraries (UMD collision)

You can load external CDN libraries (for maps, charts, data visualization, etc.) via script tags when they add clear value.

### UMD global collision

When loading multiple UMD libraries via `<script>` tags, they can overwrite each other's globals. For example, Fluent UI Web Components can overwrite globals that other UMD libraries register (such as single-letter variables like `L` or `_`).

**Best practice:** Load UMD libraries **sequentially**. After each one loads, save a reference to its global before loading the next:

```html
<script>
  (function() {
    var s = document.createElement('script');
    s.src = 'https://cdn.example.com/my-map-lib.js'; // your UMD library
    s.onload = function() {
      // Save the library's global before Fluent overwrites it
      window.MyMapLib = window.L;
      // Now safe to load Fluent
      var f = document.createElement('script');
      f.src = 'https://unpkg.com/@fluentui/web-components@beta/dist/web-components.min.js';
      document.head.appendChild(f);
    };
    document.head.appendChild(s);
  })();
</script>
```

Then use the saved reference (NOT the original global) for all API calls: `MyMapLib.map()`, `MyMapLib.marker()`, etc.

Guard initialization since scripts load asynchronously:

```javascript
function initWhenReady(data) {
  if (window.MyMapLib && typeof window.MyMapLib.map === 'function') {
    initMap(data);
  } else {
    setTimeout(() => initWhenReady(data), 100);
  }
}
```

This pattern applies to any UMD library. If you load multiple libraries that use globals, save each reference immediately after loading.

---

## Security & accessibility

### Security

Always escape user-provided text before inserting into HTML:

```javascript
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
```

Prefer `textContent` over `innerHTML` wherever possible.

### Accessibility

- Add `aria-label` to icon-only buttons and non-text interactive elements
- Ensure focus is visible on interactive elements (Fluent handles this by default)
- Use semantic structure: headings for sections, lists for groups
- Ensure readable contrast in both light and dark themes
- Respect `prefers-reduced-motion`: wrap animations in `@media (prefers-reduced-motion: no-preference) { }`

### Clipboard API is blocked

The widget iframe blocks `navigator.clipboard.writeText` via Permissions Policy. Keep clipboard as a user-initiated fallback (e.g. a "Copy" button the user clicks themselves) but never rely on it for automated flows. For sending messages to the chat, use [`app.sendMessage`](#appsendmessage--delegate-to-the-agent).

---

## Data type safety

MCP tool responses are JSON, but field values at runtime frequently differ from sample/test data: numbers arrive as strings, null fields arrive as empty strings, booleans arrive as `"true"`/`"false"` strings. **Never assume runtime types match the sample.**

When reading fields from tool data, use these defaults:

**Numeric fields** (coordinates, prices, counts, percentages):

```javascript
const lat = parseFloat(item.latitude);
if (!isFinite(lat)) { /* treat as missing */ }
```

`parseFloat` returns `NaN` for `null`, `undefined`, `""`, and non-numeric strings. `isFinite` rejects `NaN` and `Infinity`. This is safer than `Number()` which converts `""` and `null` to `0`.

**Optional fields** (descriptions, notes, any field that might be absent):

```javascript
const desc = (item.description == null || String(item.description).trim() === '')
  ? null
  : String(item.description).trim();
```

This treats `null`, `undefined`, and empty/whitespace strings as missing. Do not rely on `!= null` alone, as empty strings pass that check.

**Boolean fields** (active, enabled, completed):

```javascript
const isActive = item.active === true || String(item.active).toLowerCase() === 'true';
```

Do not use truthiness (`if (item.active)`) because the string `"false"` is truthy.

---

## Visual design defaults

These are defaults for producing polished output. They can be overridden by user requests.

### Visual states

Every widget should handle three states:

1. **Loading** — a spinner with a contextual message ("Finding attractions…" not just "Loading…")
2. **Data** — the actual content, rendered compactly
3. **Error** — a friendly message with a "Try again" button

**How "Try again" works:** if the widget knows the tool name and can call it (because the user provided a tool name and the widget uses `callServerTool`), the retry button should: show the loading state → call `app.callServerTool({ name: toolName, arguments: lastArguments })` → on success call `renderData` with the new result → on failure show the error state again. If the widget only receives data passively via `ontoolresult` (no tool name provided), the retry button can't re-trigger the tool. In that case, show a message like "Something went wrong. Please try again." and let the host handle re-invocation.

Disable action buttons while a tool call is in flight to prevent double-submission.

### Typography

- Use 2-3 font sizes max. Example: 1rem (headings, semibold 600), 0.875rem (body), 0.75rem (captions/metadata).
- Create hierarchy through font-weight (600 vs 400) and color (primary vs secondary text), not big size jumps.
- No custom fonts or external font imports. The template font stack handles it.

### Spacing

Use a consistent scale: 4px, 8px, 12px, 16px, 24px, 32px. Avoid arbitrary values like 10px, 14px, 22px.

- Card internal padding: 16px or 24px
- Gap between list items: 8px or 12px
- Gap between sections: 16px or 24px
- Border radius: 8px for small elements, 12px for cards/containers
- Use the full available width. Do NOT set max-width on the widget container.

### Color — theme tokens (do NOT hardcode)

Use theme tokens so light/dark mode works automatically. Do NOT use hardcoded color values.

**Text:**

- `var(--colorNeutralForeground1)` — primary text
- `var(--colorNeutralForeground2)` — secondary/muted text
- `var(--colorNeutralForeground3)` — tertiary text (metadata, timestamps)

**Backgrounds:**

- `var(--colorNeutralBackground1)` — primary background
- `var(--colorNeutralBackground2)` — subtle background (cards, hover states)
- `var(--colorNeutralBackground3)` — alternate subtle background

**Brand:**

- `var(--colorBrandBackground)` — accent/brand color (buttons, badges)
- `var(--colorBrandForeground1)` — text/icons on brand-colored surfaces

**Borders:**

- `var(--colorNeutralStroke1)` — borders, dividers
- `var(--colorNeutralStroke2)` — subtle borders

**Status:**

- `var(--colorStatusDangerForeground1)` — error text
- `var(--colorStatusSuccessForeground1)` — success text
- `var(--colorStatusWarningForeground1)` — warning text

Do NOT use made-up variable names like `--neutral-layer-2` or `--error`.

**Contrast rules:**

- Text on `var(--colorBrandBackground)` (brand/accent surfaces): use `var(--colorNeutralForegroundOnBrand)` (white), NOT `var(--colorNeutralForeground1)` (dark).
- Text on `var(--colorNeutralBackground1)` (default surface): use `var(--colorNeutralForeground1)` (dark).
- Always verify text is readable against its background. Dark text on blue = unreadable.

If you have to use any hardcoded brand colour (e.g. `#107c10` for success green, `#c50f1f` for error red), read [Widget development patterns §1](#1-widget-dark-mode-theming) BEFORE deploying — those colours need an `html[data-theme="dark"]` override to survive dark mode.

### Interactions

- Subtle CSS transitions on interactive elements: `transition: all 0.2s ease`
- Button labels should describe the action: "Translate", "Get Weather", "Find Attractions" (not "Submit" or "Go")
- For errors, use friendly language: "Try again" not "Retry"
- Respect `prefers-reduced-motion`: wrap animations in `@media (prefers-reduced-motion: no-preference) { }`

---

## Widget development patterns

These are the patterns the visual-design defaults above don't cover — production-only gotchas that have bit real widgets.

### 1. Widget dark-mode theming

The starter template's `applyTheme(ctx.theme)` only sets `--colorNeutral*` CSS variables. It does **not** touch hardcoded brand colors you've used for semantic tints — success greens (`#f1faf1`, `#107c10`), error reds (`#fdf3f4`, `#c50f1f`, `#8e1a1a`), warning ambers. Those stay light in dark mode and become unreadable.

**Fix:** Set `root.dataset.theme = theme` in `applyTheme()` (already done in the [starter template](#html-starter-template)) and add `html[data-theme="dark"]` CSS overrides for every hardcoded colour:

```css
/* Success tints */
html[data-theme="dark"] .success-bg { background: rgba(108, 203, 95, 0.10); }
html[data-theme="dark"] .success-fg { color: #6ccb5f; }

/* Error tints */
html[data-theme="dark"] .error-bg  { background: rgba(241, 112, 123, 0.10); }
html[data-theme="dark"] .error-fg  { color: #f1707b; }
html[data-theme="dark"] .error-icon { color: #f1707b; }
```

**Light → dark swap table:**

| Token | Light | Dark |
|---|---|---|
| Success background | `#f1faf1` | `rgba(108, 203, 95, 0.10)` |
| Success foreground | `#107c10` | `#6ccb5f` |
| Error background | `#fdf3f4` | `rgba(241, 112, 123, 0.10)` |
| Error text | `#8e1a1a` | `#f1707b` |
| Error icon | `#c50f1f` | `#f1707b` |

Use translucent `rgba` for dark tints — they read well against the `#1b1b1b` body background without being garish.

### 2. Auto-fullscreen + sticky-collapse (re-expand loop prevention)

When the user closes the M365 Copilot side panel, the host **destroys the iframe and immediately re-renders** the same tool result with a brand-new iframe. All JavaScript state (including any in-memory `autoFullscreenAttempted` flag) resets. If your widget calls `app.requestDisplayMode({ mode: 'fullscreen' })` on init, this re-fires on every close → user is trapped in a re-expand loop.

**Fix:** Persist a fingerprint of each already-auto-expanded tool result in `sessionStorage`. `sessionStorage` survives iframe destruction within the same browser tab because the `widget-renderer.usercontent.microsoft` subdomain is stable.

```js
const STORAGE_KEY = 'mcp-app:my-widget:autoFullscreenedFingerprints';

function hasAutoExpanded(result) {
  const fp = result.toolCallId || result._meta?.tool_call_id || hashResult(result);
  const list = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
  return list.includes(fp);
}

function markAutoExpanded(result) {
  const fp = result.toolCallId || result._meta?.tool_call_id || hashResult(result);
  const list = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
  list.push(fp);
  if (list.length > 50) list.shift(); // cap at 50
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}
```

- Use `sessionStorage` (NOT `localStorage`) — new browser sessions get fresh auto-fullscreen behavior.
- `app.requestDisplayMode()` takes an OBJECT `{ mode: 'fullscreen' }`, NOT a string. Returns `{ mode: actualSet }`.
- In M365 Copilot, "fullscreen" mode opens the widget in the right-hand **Content preview side panel** — not a true full-window mode.

### 3. Option-set lookup arrays must be exhaustive

If your widget maps Dataverse picklist integer codes to display labels via `OPTIONS.find(o => o.code === code)`, a missing code returns `undefined` and falls through to a default like `'Untriaged'`. KPI rollup counts (which use raw integer codes in FetchXml) stay correct → the dashboard and the table disagree. Subtle bug because it only affects records with the missing option value.

**Fix:**

1. Enumerate ALL option-set codes as named constants:

   ```js
   const SEVERITY_CRITICAL = 100000000;
   const SEVERITY_HIGH     = 100000001;
   const SEVERITY_MEDIUM   = 100000002;
   const SEVERITY_LOW      = 100000003;
   ```

2. Reference them from BOTH the lookup array AND any FetchXml `value="…"` literals.
3. Any "untriaged"/"null-severity" rollup query MUST include `<condition attribute="statecode" operator="eq" value="0"/>` — otherwise resolved-but-null-severity records inflate the count.
4. Add a code-review note: any new Dataverse option set added must propagate to the widget's constants block.

### 4. `displayMode` tracking via `onhostcontextchanged`

The host sends partial context updates — `displayMode` arrives as part of these updates, not in the initial `ontoolresult`. The SDK merges partial updates internally, so you may receive just `{ displayMode: 'fullscreen' }` without theme in the same callback.

```js
app.onhostcontextchanged = (ctx) => {
  if (ctx.theme) applyTheme(ctx.theme);
  if (ctx.displayMode) document.body.dataset.display = ctx.displayMode;
};
```

CSS:

```css
body[data-display="fullscreen"] #widget-root { max-width: none; }
body[data-display="fullscreen"] .kpi-grid { grid-template-columns: repeat(5, 1fr); }
```

### 5. `||` vs `??` for stale zero values

`??` (nullish coalescing) only falls through for `null` / `undefined`. A stale `0` is NOT nullish, so `0 ?? freshCount` returns `0`, not `freshCount`. If render uses `||` (which treats `0` as falsy and falls through) but a click handler uses `??`, they'll read different values when one source has a stale `0` — render shows the fresh count, handler sees the stale zero and blocks the action.

**Rule:** render-conditional and click-handler must use **identical** data precedence. If render uses `||`, handler must also use `||`.

```js
// ❌ Render uses ||, handler uses ?? — stale 0 causes mismatch
const renderCount = rollupCounts || latestData?.x;    // render
const handlerCount = latestData?.x ?? rollupCounts;   // handler — 0 doesn't fall through

// ✅ Both use ||
const count = rollupCounts || latestData?.x;
```

### 6. Widget state lost on display-mode change

`requestDisplayMode('fullscreen')` causes the host to re-render the widget **from the cached initial `structuredContent`**. All optimistic UI updates (status changes, counts, badges that the user changed via HITL) are gone. The Dataverse write succeeded; the display reset.

**Fix:** Either:

- Track all user-initiated state changes in top-level variables (outside the render function) or in `sessionStorage`. When the widget re-renders after a mode change, merge the persisted state with the initial `structuredContent`.
- OR re-fetch the data from Dataverse via `view_data` after a mode change to get the actual current state.

### 7. Refresh-spinner contract

Refresh buttons that call `app.sendMessage()` to ask the agent to re-invoke the tool MUST keep the spinner on until `app.ontoolresult` fires with fresh data — NOT a short fixed timeout. The agent's re-invocation cycle (parse prompt → call tool → return result) typically takes 15–30s in M365 Copilot. A 5–10s safety timeout fires prematurely and stops the spinner before the new widget data lands.

**Pattern:** set `refreshing=true`, re-render to show the spinner, call `sendMessage`, rely on `ontoolresult` to clear `refreshing` and re-render with fresh data. Use a LONG safety timeout (60s+) ONLY as a stuck-state fallback in case the agent never re-invokes the tool.

---

## Tool landscape — `callServerTool` vs `sendMessage`

Choosing the wrong invocation method for an MCP tool is the **single most common widget debugging dead-end**. The button "succeeds", no error fires, but nothing renders and nothing changes.

| Tool | Invocation method | Use case | Renders UI in chat? |
|---|---|---|---|
| `view_data` | `callServerTool` | Get base FetchXml + first page of records for a Dataverse view | ❌ No (data only) |
| `load_data` | `callServerTool` | Fetch additional pages or run custom FetchXml queries | ❌ No (data only) |
| `edit_record` | `callServerTool` | Get server-validated field metadata for an existing record | ❌ No (metadata only) |
| `create_record` | `callServerTool` | Get server-validated field metadata for a new record | ❌ No (metadata only) |
| `_save_record` | `callServerTool` | Commit a create or update to Dataverse | ❌ No (write op) |
| `get_row_summary` | `callServerTool` | AI summary of a record | ❌ No — **not viable programmatically** |
| `view_data` | `sendMessage` | Open a Dataverse data grid inline in chat | ✅ Yes (grid widget) |
| `create_record` | `sendMessage` | Open HITL create form inline in chat | ✅ Yes (form widget) |
| `view_record` | `sendMessage` | Open HITL read-only form in chat | ✅ Yes (form widget) |
| `edit_record` | `sendMessage` | Open HITL edit form in chat | ✅ Yes (form widget) |

### The cardinal rule

**`callServerTool`** calls the tool directly from the widget. The result comes back to your JavaScript. No UI renders in chat. Use this for data fetching and silent write-backs.

**`sendMessage`** posts a user-turn into the chat, asking the agent to call the tool. The agent calls it from the chat side, which triggers the HITL UI (forms, grids) to render inline in chat. Use this when you need the user to see and interact with a form or grid.

**If you use `callServerTool` for a tool that renders UI in chat (`create_record`, `view_data`, `view_record`), it silently succeeds but nothing renders and nothing changes.**

---

## `view_data` — first page + FetchXml extraction

### When to use

You need to display a data grid inside the widget and want server-side paging. `view_data` gives you the first page of records plus the base FetchXml and column metadata that you'll reuse for subsequent `load_data` calls.

### Call pattern

```js
const result = await app.callServerTool({
  name: 'view_data',
  arguments: {
    table_name: 'zava_issue',
    fields: ['zava_name', 'zava_severity', 'zava_issuestatus'],
    natural_language_filter: 'all issues for project Riverside Plaza'  // optional
  }
});
```

### Response shape

```
result._meta = {
  dataSet: {
    columns: [{ name, displayName, dataType, options? }],
    records: { "<rowId>": { "<colName>": "<value>", ... }, ... },
    sortedRecordIds: ["<rowId>", ...],
    totalResultCount: 47,     // total across ALL pages
    primaryIdAttribute: "zava_issueid"
  },
  fetchXml: "<fetch count=\"10\" ...>...</fetch>"   // base query — reuse for load_data
}
```

### Key facts

- Server caps at `count="10"` by default — you'll almost always need `load_data` for more rows.
- `natural_language_filter` is parsed server-side by the agent (e.g. `'all issues for project Riverside Plaza'` → FetchXml filter on lookup). Bypasses FK GUID lookup.
- **Option-set label resolution:** `columns[i].options = [{value, label}]` — match by `value`.
- **The FetchXml may contain a baked-in `paging-cookie`** — strip it before passing to `load_data`: `fx.replace(/\s+paging-cookie="[^"]*"/g, '')`

---

## `load_data` — subsequent pages & custom FetchXml

### When to use

- **Paging:** fetch page 2, 3, etc. after `view_data` gave you page 1 and the base FetchXml.
- **Custom queries:** run any FetchXml you build yourself — filtered counts, specific sorts, etc.
- **Rollup counts:** when you need "5 Critical, 12 High" KPI numbers (see Aggregate Workaround below).

### Call pattern

```js
const result = await app.callServerTool({
  name: 'load_data',
  arguments: {
    fetchXml: '<fetch page="2" count="25"><entity name="zava_issue">...</entity></fetch>'
  }
});
```

### Response shape (differs from `view_data`)

```
result._meta = {
  records: { "<rowId>": { "<colName>": "<value>", ... }, ... },   // NOT nested in dataSet
  sortedRecordIds: ["<rowId>", ...],
  totalResultCount: 47,
  pagingCookie: "..."    // camelCase — NOT paging-cookie
}
// NOTE: columns NOT included — reuse from the initial view_data call
```

| Property | `view_data` | `load_data` |
|---|---|---|
| Records | `_meta.dataSet.records` | `_meta.records` |
| Columns | `_meta.dataSet.columns` | NOT included |
| Sort order | `_meta.dataSet.sortedRecordIds` | `_meta.sortedRecordIds` |
| Total count | `_meta.dataSet.totalResultCount` | `_meta.totalResultCount` |
| Paging cookie | N/A | `_meta.pagingCookie` |

### Server-side paging pattern

```
1. view_data ONCE → cache fetchXml + columns
2. Strip paging-cookie from fetchXml
3. For each page: rewrite <fetch page="N" count="PAGE_SIZE"> → load_data
4. Merge _meta.records using _meta.sortedRecordIds ordering
```

### Critical paging rules

- **DO NOT chain `paging-cookie`** between pages — Dataverse can't always match prior cookies through the MCP path. Use plain `<fetch page="N">` + a stable tiebreaker `<order attribute="<primaryKey>" descending="false"/>` for deterministic offset paging.
- **Dedup paged results on the actual ID property** returned by your row mapper. If your mapper returns `{ recordId: rowId }`, dedup on `i.recordId` — NOT `i.id`. Mismatched keys produce `Set([undefined])` which filters EVERYTHING out, masking the real bug as "load_data ignores page attribute."
- **Gate initial render** to avoid empty-table flash: `displayedIssues = (highestPageFetched > 0 && Array.isArray(loadedIssues)) ? loadedIssues : data.issues`

### Aggregate FetchXml — does NOT work via `load_data`

`load_data` does NOT surface aggregate-grouped rows from FetchXml with `aggregate="true" groupby="true"`. The response shows correct `totalResultCount` for the group count but `records: {}` and `sortedRecordIds: []`. The MCP adapter strips synthetic aggregate rows because they have no primary key.

**Workaround — parallel count queries:**

Issue one count-only filtered query per bucket using `returntotalrecordcount="true"` and read `totalResultCount`:

```js
const countFx = (extra = '') =>
  `<fetch page="1" count="1" returntotalrecordcount="true">
    <entity name="zava_issue">
      <attribute name="zava_issueid"/>
      <filter type="and">
        <condition attribute="zava_project" operator="eq" value="${projectGuid}"/>
        ${extra}
      </filter>
    </entity>
  </fetch>`;

const [total, critical, high, medium, low] = await Promise.all([
  loadData(app, countFx()),
  loadData(app, countFx('<condition attribute="zava_severity" operator="eq" value="100000000"/>')),
  loadData(app, countFx('<condition attribute="zava_severity" operator="eq" value="100000001"/>')),
  loadData(app, countFx('<condition attribute="zava_severity" operator="eq" value="100000002"/>')),
  loadData(app, countFx('<condition attribute="zava_severity" operator="eq" value="100000003"/>')),
]);
// Each result: r._meta.totalResultCount
```

---

## `edit_record` — server-validated metadata for UPDATE

### When to use

You need to UPDATE a specific Dataverse record from the widget. Rather than trusting agent-supplied GUIDs (which LLMs hallucinate) or hand-building field metadata (which breaks on schema changes), call `edit_record` first. The **server** resolves the record by GUID and returns canonical metadata — field names, data types, picklist options, validation rules, and the real `recordId`.

### Why not trust agent GUIDs?

LLMs hallucinate GUIDs even when the tool prompt says "include the Dataverse GUID." A bad GUID looks syntactically valid (`eebff54b-da3c-f111-bec6-00224805f426`) but causes HTTP 404 `0x80040217 "Entity 'X' With Id = ... Does Not Exist"` when you try to save. The only safe pattern is server validation via `edit_record`.

### Call pattern

```js
const result = await app.callServerTool({
  name: 'edit_record',
  arguments: {
    table_name: 'zava_issue',
    record_id: issueGuid,                    // GUID from agent data — will be validated
    column_names: ['zava_severity'],          // only columns you plan to edit
    source_text: 'Set severity to High'       // optional rationale
  }
});
```

### Response shape

```
result.structuredContent = {
  entities: [{
    recordId: "<canonical GUID>",              // USE THIS, not the agent's
    correlationId: "<server-issued UUID>",      // REQUIRED for _save_record
    entityName: "zava_issue",
    entityPluralName: "zava_issues",
    fields: [{
      fieldName: "zava_severity",
      displayName: "Severity",
      dataType: "Picklist",
      isReadOnly: false,
      value: null,
      userValue: 100000001,                    // current value
      existingValue: 100000001,
      validation: {
        optionSet: {
          options: [
            { value: 100000000, label: "Critical" },
            { value: 100000001, label: "High" },
            ...
          ]
        }
      }
    }]
  }]
}
// Also available at result._meta.entities[0] — check both paths
```

---

## `create_record` — server-validated metadata for CREATE

### When to use

Your widget has a "New Record" button that should create a Dataverse record with pre-filled values — **instantly**, without routing through the chat HITL form (which takes 15–30 seconds). Call `create_record` to get server-authoritative field metadata (data types, picklist options, validation rules, defaults), then populate the fields and call `_save_record`.

If you want the chat HITL form to render so the user can edit fields before saving, use [`app.sendMessage`](#appsendmessage--delegate-to-the-agent) instead — NOT `callServerTool('create_record')`.

### Call pattern

```js
const result = await app.callServerTool({
  name: 'create_record',
  arguments: {
    table_name: 'zava_issue',
    column_names: ['zava_name', 'zava_severity', 'zava_project']  // optional filter
  }
});
```

### Response shape

Same as `edit_record` but with empty/default values. The key difference: `correlationId` from this response is **required** for the subsequent `_save_record` call — client-generated UUIDs are rejected.

```
result._meta.entities[0] = {
  correlationId: "<server-issued UUID>",     // MUST use this, not crypto.randomUUID()
  entityName: "zava_issue",
  entityPluralName: "zava_issues",
  fields: [{
    fieldName: "zava_name",
    dataType: "SingleLine.Text",
    value: null,
    userValue: null,
    validation: { ... }
  }, ...]
}
```

### `formValues` format

| Field type | Format | Example |
|---|---|---|
| Text / Memo | String | `'Cracked foundation'` |
| Whole Number / Picklist | Integer | `100000001` |
| Currency / Decimal | Number | `45000.50` |
| Date (TimeZoneIndependent) | `YYYY-MM-DD` (no Z) | `'2026-06-03'` |
| DateTime (TimeZoneIndependent) | `YYYY-MM-DDTHH:mm:ss` (no Z) | `'2026-06-03T09:30:00'` |
| Lookup | Object | `{ value: '<GUID>', label: 'Display Name', tableName: 'target_table' }` |
| Boolean | Boolean | `true` / `false` |

---

## `_save_record` — commit CREATE or UPDATE

### When to use

After calling `edit_record` (for UPDATE) or `create_record` (for CREATE), you've modified the field values and built the `fieldDecisions` array. Now commit the changes to Dataverse.

**Never call `_save_record` without first calling `edit_record` or `create_record`.** You need the server-issued `correlationId`, the full `fields[]` metadata, and the canonical `entityName`/`entityPluralName`.

### Wire protocol

```js
await app.callServerTool({
  name: '_save_record',
  arguments: {
    agent: 'data_entry_agent',
    message: {
      tool_name: '_save_record',
      tool_output: {
        contractVersion: '1.0.0',              // THREE-part semver — NOT '1.0'
        correlationId: entity.correlationId,    // FROM edit_record/create_record response
        decidedAt: new Date().toISOString(),
        entityName: 'zava_issue',
        entityPluralName: 'zava_issues',
        fields: entity.fields,                 // FULL metadata array — all fields, not just changed
        fieldDecisions: [{
          fieldName: 'zava_severity',
          status: 'edited',                    // 'edited' or 'approved'
          finalValue: 100000001,               // the new value
          originalValue: null                  // the value before editing
        }],
        formUUID: crypto.randomUUID(),         // REQUIRED
        metadata: {
          reviewChannel: 'AgentFeed',
          reviewDuration: 5.2,                 // seconds since edit started
          submittedBy: '00000000-0000-0000-0000-000000000000'
        },
        recordId: entity.recordId || '',       // GUID for UPDATE, empty string '' for CREATE
        reviewerId: '00000000-0000-0000-0000-000000000000',
        reviewId: '00000000-0000-0000-0000-000000000000',
        status: 'partially_approved'           // 'partially_approved' if any edited, 'approved' if none
      }
    }
  }
});
```

### Key technical facts

| Fact | Detail |
|---|---|
| `recordId` for CREATE | Must be empty string `""` — not a GUID, not omitted |
| `recordId` for UPDATE | Must be the server-supplied GUID from `edit_record` — not the agent's |
| `fields[]` scope | FULL form metadata for ALL fields (not just changed ones) |
| Where edited values go | `fieldDecisions[].finalValue` — `fields[].value` and `fields[].userValue` must be `null` |
| `correlationId` | MUST come from `edit_record`/`create_record` response — client UUIDs rejected |
| `formUUID` | REQUIRED — `crypto.randomUUID()` works |
| `contractVersion` | `'1.0.0'` (three-part semver) |
| `status` | `'partially_approved'` if any field has `status: 'edited'`; `'approved'` only when no edits |
| `reviewerId`, `reviewId` | Both zero GUID |
| `metadata.submittedBy` | Zero GUID |
| `metadata.reviewDuration` | Seconds (number) |

### Success response

```
result._meta.hitl_response = {
  status: 'ok',
  recordId: '<newOrExistingGuid>'    // for CREATE, this is the new record GUID
}
```

---

## `app.sendMessage` — delegate to the agent

### When to use

- **HITL forms in chat:** you want a create/edit/view form to render inline in the chat for the user to interact with — `callServerTool` won't trigger this UI.
- **Dataverse grid in chat:** you want a data grid to render inline — same reason.
- **Widget refresh:** you want the agent to re-invoke your widget's own MCP tool so it rerenders with fresh data.
- **Chained operations:** you want the agent to create a record AND then open the workbench for it — one prompt can chain both.

### The cardinal rule (again)

`sendMessage` MUST receive an **object**, NOT a string. Passing a string causes Zod parse error `params: <text> (string, expected: object)` — silently swallowed by the JSON-RPC transport. No exception, no error, just nothing happens.

```js
// ❌ WRONG — silent failure, no error thrown
await app.sendMessage("Please create a new issue");

// ✅ CORRECT
await app.sendMessage({
  role: 'user',
  content: [{ type: 'text', text: 'Please create a new issue...' }]
});
```

### Pattern: open HITL create form in chat

```js
async function openCreateForm(projectNumber, projectName, projectGuid) {
  await app.sendMessage({
    role: 'user',
    content: [{ type: 'text', text:
      `Please create a new issue in the zava_issue table for project ` +
      `${projectNumber} (${projectName}) — project record id ${projectGuid}. ` +
      `Use these initial values and call the create_record tool (not view_data) ` +
      `so the HITL create form opens in this chat:\n` +
      `• zava_name: "New issue from workbench"\n` +
      `• zava_severity: High\n` +
      `• zava_project: ${projectGuid}\n` +
      `Do not call _save_record yourself — I will click Save in the form.`
    }]
  });
}
```

### Pattern: open data grid in chat

```js
async function openDataGrid(projectGuid) {
  await app.sendMessage({
    role: 'user',
    content: [{ type: 'text', text:
      `Please open a Dataverse data grid inline in this chat showing every issue for ` +
      `project record id ${projectGuid}. ` +
      `Call the view_data tool on the zava_issue table, filtered to this project, ` +
      `sorted by reported date descending, top 25 rows. ` +
      `Do not call create_record, view_record, or any save tool — view_data only.`
    }]
  });
}
```

### Pattern: refresh widget with fresh data

```js
let refreshing = false;

async function refreshWidget(projectNumber) {
  refreshing = true;
  renderWidget(currentData);  // shows spinner
  await app.sendMessage({
    role: 'user',
    content: [{ type: 'text', text:
      `Please re-call the project_workbench tool with ProjectIdentifier "${projectNumber}" ` +
      `so the widget rerenders with fresh data.`
    }]
  });
  // 60s safety timeout — ontoolresult is the real "done" signal
  setTimeout(() => { if (refreshing) { refreshing = false; renderWidget(currentData); } }, 60000);
}
```

### Pattern: chained create → open workbench

```js
await app.sendMessage({
  role: 'user',
  content: [{ type: 'text', text:
    `Create a new project with name "Lakeside Towers" via create_record on zava_project. ` +
    `After the HITL save completes and you have the new Project # (PRJ-#####), ` +
    `immediately call the project_workbench tool with that PRJ-##### as the ProjectIdentifier.`
  }]
});
```

### Prompt engineering rules for `sendMessage`

- **Name the exact tool** — `"call the create_record tool (not view_data)"` — otherwise the agent may pick the wrong one
- **Forbid agent self-save** — `"Do not call _save_record yourself"` — the form's built-in "Accept and save" button handles it
- **Pass lookup GUIDs in the text** — the agent maps them to lookup fields on the form
- **Option-set values as labels** — `"severity: High"` — the agent resolves to integer codes

---

## `get_row_summary` — not viable programmatically

### When you hit this

You want an AI-generated summary of a Dataverse record. The tool exists but throws Zod error `[{expected:"record", code:"invalid_type", path:["structuredContent"]}]`.

### Why it doesn't work

The Zod error masks the real server error in `content[0].text`:

- Without `aiskillconfig`: `"Row summary is not configured for this entity."`
- With `aiskillconfig`: `"'inputText' was expected to be a text input variable but was not found"`

`get_row_summary` requires a column→prompt-variable mapping set up by the **Power Apps Modern Forms designer's "Record summary" AI control** — a maker portal UI. This can't be wired programmatically via Dataverse API.

### Workaround

For widgets already displaying rich context, delegate to the agent via [`app.sendMessage`](#appsendmessage--delegate-to-the-agent):

```js
await app.sendMessage({
  role: 'user',
  content: [{ type: 'text', text:
    'Please summarize the data currently displayed in this widget. ' +
    'Do not call any tools — summarize from the rendered content.'
  }]
});
```

This produces higher-quality summaries than a single-column AI Builder prompt would.

---

## `search_lookup_data` — HITL lookup autocomplete (internal)

This is a **platform-internal verb** — you don't call it directly from widget code. It fires automatically when the HITL form's lookup field autocomplete triggers.

### Wire details (for debugging)

Transport: `POST EventListener/Client?EventId=ExecuteAction` with `clientData.Verb = "search_lookup_data"`

```
Request: { targetEntity: "zava_project", searchText: "River" }
Response: { _meta: { rows: [{ id: "<GUID>", entityType: "zava_project", values: { zava_name: "Riverside Plaza" } }] } }
```

---

## Deploying widget HTML — Dataverse PATCH

PA Studio's Modify wizard does NOT expose an HTML editor for MCP App widgets — there's no "paste HTML here" textbox. You deploy the widget by directly PATCHing the Dataverse `mcpresourcecontent` row that holds the HTML.

### Primary path — use the deploy script

The skill ships a reusable PowerShell script at [`scripts/deploy-widget.ps1`](../scripts/deploy-widget.ps1) that handles every gotcha below (token acquisition, UTF-8 read, size-aware JSON serialization, verification). **Always reach for the script first — do NOT hand-PATCH unless the script can't express what you need.**

```powershell
# Fast path — content ID already known (cached from earlier discovery)
pwsh -File ./scripts/deploy-widget.ps1 `
  -WidgetFile ./customtools/issue_triage/tool.html `
  -ContentId  4805c935-cf53-f111-a824-00224805f249

# First-time discovery — resolve the row by tool name
pwsh -File ./scripts/deploy-widget.ps1 `
  -WidgetFile ./customtools/issue_triage/tool.html `
  -ToolName   issue_triage `
  -McpAppName "Zava Construction MCP"

# With a version-marker assertion (recommended for HITL iteration loops)
pwsh -File ./scripts/deploy-widget.ps1 `
  -WidgetFile ./customtools/issue_triage/tool.html `
  -ContentId  4805c935-cf53-f111-a824-00224805f249 `
  -VerifyMarker widget-v23-darkmode-fix
```

The script:

1. Reads the env URL from `pac org who` (override with `-EnvUrl`) — matches the [`dataverse-prerequisites`](../../dataverse-prerequisites/SKILL.md) convention used across all skills in this repo.
2. Acquires a Bearer token via `az account get-access-token --resource $envUrl --query accessToken -o tsv`.
3. Optionally resolves `-ToolName` → `mcpserver` → `mcptool` → `mcpresource` → `mcpresourcecontent` ID (one Web API round-trip per hop).
4. Reads the HTML as **true UTF-8** (PS 5.1 `Get-Content -Raw` would mangle BOM-less files as Windows-1252).
5. Serializes the body with `ConvertTo-Json` for files < ~80KB; auto-falls back to `JavaScriptSerializer` for larger payloads (because `ConvertTo-Json` wraps strings >80KB as `{"value":"…"}` and silently truncates).
6. PATCHes `mcpresourcecontents(<id>)` with `text` (NOT `content`) as UTF-8 bytes + explicit charset.
7. GETs the row back and asserts `.text.Length` matches the local file; optionally asserts a `-VerifyMarker` string is present in the deployed HTML.

Prerequisites: PAC CLI authenticated (`pac auth create --deviceCode`) AND Azure CLI logged in (`az login`). See [`dataverse-prerequisites/SKILL.md`](../../dataverse-prerequisites/SKILL.md) for full setup.

### Schema reference

The script resolves the chain below — knowing it helps when debugging:

- `mcpserver` — one per MCP App (display name = MCP server name)
- `mcptool` (FK `mcpserverid`) — one per tool (`name` matches the tool's logical name)
- `mcpresource` (FK `mcpserverid`) — one per UI resource (convention: `name` matches the tool's logical name)
- `mcpresourcecontent` (FK `mcpresourceid`, set name `mcpresourcecontents`) — the `text` Memo column holds the widget HTML

> The Web API body column is `text`, NOT `content`. Using `content` returns error `0x80060888 ResourceDoesNotExists`.

### Hand-rolled PATCH (only if the script can't be used)

If you need to PATCH outside the script — e.g. from a CI pipeline that can't shell out to `pac` — keep these rules straight:

```powershell
# 1. Env URL + token (matches dataverse-prerequisites)
$envUrl = "https://<org>.crm.dynamics.com"
$token  = az account get-access-token --resource "$envUrl" --query accessToken -o tsv
$headers = @{
  Authorization      = "Bearer $token"
  Accept             = 'application/json'
  'If-Match'         = '*'
  'OData-MaxVersion' = '4.0'
  'OData-Version'    = '4.0'
}

# 2. UTF-8 read (CRITICAL — PS 5.1 Get-Content -Raw is wrong for BOM-less files)
$html = [System.IO.File]::ReadAllText($widgetFile, [System.Text.Encoding]::UTF8)

# 3a. Serialize (small body — safe for ConvertTo-Json)
$body = "{`"text`":" + ($html | ConvertTo-Json -Compress) + "}"

# 3b. Serialize (large body — > ~80KB — use JavaScriptSerializer instead;
#     ConvertTo-Json wraps and truncates long strings)
Add-Type -AssemblyName System.Web.Extensions
$jss = New-Object System.Web.Script.Serialization.JavaScriptSerializer
$jss.MaxJsonLength = [int]::MaxValue
$dict = New-Object 'System.Collections.Generic.Dictionary[string,string]'
$dict.Add('text', $html)
$body = $jss.Serialize($dict)

# 4. PATCH as UTF-8 bytes with explicit charset
$bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($body)
Invoke-WebRequest -UseBasicParsing -Uri "$envUrl/api/data/v9.2/mcpresourcecontents($contentId)" `
  -Method Patch -Headers $headers -Body $bodyBytes `
  -ContentType 'application/json; charset=utf-8'
```

### Verification

- `GET .../mcpresourcecontents($id)?$select=text` — confirm `.text.Length` matches local
- Byte-level decode: `[System.Text.Encoding]::UTF8.GetString($resp.RawContentStream.ToArray())`
- No PA Studio Save/Publish needed — unmanaged solution serves `mcpresourcecontent` live (subject to widget cache rules below)

### `files.autoSave` gotcha

When VS Code `files.autoSave` is OFF, in-buffer edits to widget HTML are NOT written to disk until you save the buffer. Any out-of-process consumer (PowerShell deploy scripts, the test harness) reads stale disk content. Either: (a) save the buffer (Ctrl+S) before deploying, or (b) write the changed content to a new file via a `create_file`-style tool that always hits disk, then deploy from the new file.

The deploy script's `-VerifyMarker` flag is a cheap insurance policy here — embed a version comment like `<!-- widget-v23-darkmode-fix -->` near the top of `tool.html`, then pass `-VerifyMarker widget-v23-darkmode-fix` to the script. If the marker is missing from the round-trip GET, you know the file wasn't saved before deploy.

---

## Playwright workarounds for nested widget iframes

MCP App widgets run inside **nested cross-origin iframes**: `iframe[title="MCP App: <name>"] > iframe[title="MetaOS Widget Host"]`. Playwright's high-level click sometimes fails to dispatch events that reach the wired listeners in this nested context. The click "hits" the DOM element but the event doesn't propagate correctly through the iframe boundary.

### Symptom

`mcp_playwright_browser_click` returns success — no modal opens, no status changes, no activity-log entry. Looks like the button is broken.

### Workaround

Use `browser_evaluate` to dispatch the click in the iframe's own document context:

```js
mcp_playwright_browser_evaluate({
  target: elementRef,
  function: "(button) => { button.click(); return { labelAfter: button.innerText }; }"
});
```

Always verify post-click state (button label change, activity-log entry, modal close) to detect silent failure.

### Diagnostic: expose `app` on window

Temporarily add `window.__app = app;` after `await app.connect()` to enable direct `app.callServerTool` calls from `frame.evaluate`. The MCP App SDK's `app` object is closure-scoped — not on `window` by default. **Remove after debugging.**

---

## Widget cache behavior — full rules

The M365 Copilot widget renderer **aggressively CDN-caches** the `mcpresourcecontent` HTML. The cache is keyed to the conversation, not to the Dataverse row's modified timestamp. Within an existing conversation, the cached widget HTML survives page reloads, widget close/reopen, and even re-prompting the agent to re-invoke the tool.

| Action | Busts widget HTML cache? |
|---|---|
| `location.reload()` on host page | ❌ No |
| Closing and re-opening the widget | ❌ No |
| Re-prompting agent in same conversation | ❌ No |
| Waiting a few minutes | ❌ No |
| Starting a new chat conversation | ✅ Yes (usually) |
| New conversation + re-invoke tool | ✅ Yes (reliable) |
| `?cb=…` URL params on agent URL | ❌ No |

After PATCH, expect a ~1-version lag. The ONLY reliable way to see fresh widget HTML is a **brand-new conversation that re-invokes the tool**.

### Verify fresh load

Confirm by checking the iframe `ref` prefix changes in Playwright snapshots (e.g. `f248` → `f250`) and the widget's activity log starts empty.

The widget's own internal Refresh button re-fetches DATA (via `app.sendMessage` round-trip), NOT HTML/CSS — see [Refresh-spinner contract](#7-refresh-spinner-contract).

See also: [phase-5-test.md cache rules](phase-5-test.md) — Phase 5 covers the M365 testing workflow built around this cache behaviour.

---

## M365 Copilot "Show Inline" button

When your widget auto-expands via `requestDisplayMode('fullscreen')` and the user closes the side panel, M365 shows a "Show inline" button on the widget message in chat.

**The button's label is misleading.** "Show inline" does NOT render the widget inline in the chat stream. It **toggles the side panel back open** — identical to the original fullscreen behavior.

UX implications:

- Don't tell users "click Show Inline to see a compact view" — that's not what it does.
- If your widget's auto-fullscreen loop prevention (see [§2 Auto-fullscreen sticky-collapse](#2-auto-fullscreen--sticky-collapse-re-expand-loop-prevention)) is not implemented, this button will also trigger the re-expand loop.

---

## Phase 3 troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Widget renders, agent answers normally, but the widget content is empty / stub | Reading from `result.data` or `result.content` | Read from `result.structuredContent` — see [App API](#receiving-tool-data) |
| Widget content always empty, even though agent's text answer is correct | AI-Builder-prompt-backed tool — `structuredContent` is null | Fall back to parsing `result.content[0].text` (strip ```json fences) — see [Receiving tool data](#receiving-tool-data) |
| `App is not a constructor` runtime error | `import App from '…'` (default) instead of `import { App } from '…'` (named) | Use `{ App }` with curly braces — see [Importing App](#importing-app) |
| Widget looks broken in M365 Copilot dark mode (bright green/red blocks) | `applyTheme()` only swaps `--colorNeutral*` tokens, not hardcoded brand colors | Add `html[data-theme="dark"]` overrides — see [§1 Dark-mode theming](#1-widget-dark-mode-theming) |
| Auto-fullscreen widget re-opens itself every time the user closes the side panel | In-memory `autoFullscreenAttempted` flag resets with each iframe destruction | Persist a fingerprint in `sessionStorage` — see [§2 Auto-fullscreen sticky-collapse](#2-auto-fullscreen--sticky-collapse-re-expand-loop-prevention) |
| Optimistic UI updates revert after `requestDisplayMode` | Host re-renders widget from cached initial `structuredContent` | Re-query Dataverse via `view_data` after fullscreen toggle — see [§6 State lost on display-mode change](#6-widget-state-lost-on-display-mode-change) |
| Widget badges show "Untriaged" but rollup counts include the same records | Option-set lookup array missing one or more codes | Enumerate every code as a named constant — see [§3 Option-set exhaustiveness](#3-option-set-lookup-arrays-must-be-exhaustive) |
| Render shows count, click handler thinks count is 0 | Stale `0` slipping through `??` (only nullish falls through) | Use `||` consistently in both render and handler — see [§5 `||` vs `??`](#5--vs--for-stale-zero-values) |
| Widget's `New Issue` (or other CREATE) button "succeeds" but no form appears and no record is created | Widget called `app.callServerTool({ name: 'create_record' })` directly — silent no-op | Switch to the `app.sendMessage` HITL pattern — see [Tool landscape](#tool-landscape--callservertool-vs-sendmessage) |
| Widget's `Open data grid` button "succeeds" but no Dataverse grid appears in chat | Same root cause — `view_data` via `callServerTool` doesn't render UI | Route through `app.sendMessage` asking the agent to call `view_data` — see [`app.sendMessage` patterns](#pattern-open-data-grid-in-chat) |
| `sendMessage` does nothing, no error in console | Passed a string instead of an object | `sendMessage` requires `{ role: 'user', content: [{ type: 'text', text: '…' }] }` — see [The cardinal rule (again)](#the-cardinal-rule-again) |
| Widget's `Refresh` button does nothing visible | Widget tried to re-fetch its own data via `callServerTool` instead of asking the agent to re-call the tool | Use `app.sendMessage` asking the agent to re-invoke. Rely on `ontoolresult` to clear the spinner — see [§7 Refresh-spinner contract](#7-refresh-spinner-contract) |
| Refresh spinner stops before fresh data arrives | Short fixed timeout fires before agent's 15-30s re-invocation cycle completes | Use 60s+ safety timeout AS A FALLBACK; rely on `ontoolresult` as the real done signal |
| `_save_record` 400 / silently no-op (UPDATE flow) | `value` not null, `userValue` missing, or `message` passed as string | Re-check payload against [`_save_record` wire protocol](#_save_record--commit-create-or-update) |
| `_save_record` fails with HTTP 404 `Entity 'X' With Id = … Does Not Exist` | Used agent-supplied GUID instead of server-validated one | Two-step pattern: `edit_record` first → use the server's `recordId` in `_save_record` — see [`edit_record`](#edit_record--server-validated-metadata-for-update) |
| `_save_record` errors with Pydantic `union_tag_not_found` / missing `dataType` | Trying to hand-build a CREATE save payload from `app.sendMessage` HITL form | Don't — let the chat-side form's **Accept and save** button do the save |
| HITL form opened but `Save` / `Submit` button not found in tests | Wrong label — the create form's button is **`Accept and save`** | Locate by exact text `Accept and save` |
| `view_data` empty even though Dataverse has matching rows | `count="10"` server cap; rows exist but on later pages | Use `load_data` with explicit `page="2"` etc. — see [server-side paging pattern](#server-side-paging-pattern) |
| Page 2+ of grid shows same rows as page 1 | Chained `paging-cookie` between pages | Use plain `<fetch page="N">` + tiebreaker `<order attribute="<primaryKey>">` — see [critical paging rules](#critical-paging-rules) |
| Aggregate FetchXml returns `records: {}` despite `totalResultCount` being correct | MCP `load_data` adapter strips aggregate-grouped rows (no primary key) | Use parallel count queries with `returntotalrecordcount="true"` — see [Aggregate workaround](#aggregate-fetchxml--does-not-work-via-load_data) |
| Playwright `browser_click` returns success but the widget button handler never fires | Nested cross-origin iframe boundary | Use `browser_evaluate` with `(button) => button.click()` — see [Playwright workarounds](#playwright-workarounds-for-nested-widget-iframes) |
| Widget HTML deploy via PATCH succeeded but emojis/symbols render garbled | PowerShell 5.1 `Get-Content -Raw` decoded BOM-less UTF-8 as Windows-1252 | Use [`scripts/deploy-widget.ps1`](../scripts/deploy-widget.ps1) — it reads via `[System.IO.File]::ReadAllText(..., UTF8)`. Or fix the hand-rolled call — see [Hand-rolled PATCH](#hand-rolled-patch-only-if-the-script-cant-be-used) |
| `mcpresourcecontents` query returns `0x80060888` | Wrong body column name | Field is `text`, not `content` |
| Widget HTML deploy "succeeded" but PowerShell 5.1 truncated the body | `ConvertTo-Json` wraps strings >~80KB as `{"value":"..."}` and truncates | Use [`scripts/deploy-widget.ps1`](../scripts/deploy-widget.ps1) — it auto-falls back to `JavaScriptSerializer` past the threshold |
| Just deployed widget; activity log shows old text/behaviour | MCP App iframe is cached; `location.reload()` doesn't clear it | Start a **new chat conversation** with the agent — see [Widget cache behaviour](#widget-cache-behavior--full-rules) |
| "Show inline" button doesn't render widget inline as expected | Misleading label — it toggles the side panel | UX nit; if you have an auto-fullscreen loop, prevent it via [§2 sessionStorage fingerprint](#2-auto-fullscreen--sticky-collapse-re-expand-loop-prevention) |

---

## What's next

Once the widget is deployed and looking right:

- Re-publish the declarative agent so M365 routes to the tool → [phase-4-publish.md](phase-4-publish.md)
- Test the end-to-end flow in M365 Copilot → [phase-5-test.md](phase-5-test.md)
- Debug any tool-invocation or rendering issues → [phase-6-debug.md](phase-6-debug.md)
- Verify Dataverse persistence (UPDATE / CREATE writes landed correctly) → [phase-7-verify.md](phase-7-verify.md)
