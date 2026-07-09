# Phase 5 — Test the tool end-to-end in M365 Copilot

> **Reference for:** The [`power-apps-declarative-agent`](../SKILL.md) skill.
>
> **What this covers:** How to actually exercise the agent inside the M365 Copilot chat surface to confirm the full pipeline (prompt → KS grounding → tool → widget) is working. The cache rules you MUST defeat to see your latest changes, the three test scenarios that catch the realistic regressions (happy / empty input / bogus identifier), the misleading "Show inline" button, and which browser-console noise is normal vs. real.

---

## When you're in Phase 5

You're in Phase 5 when you've completed [Phase 4](phase-4-publish.md) (Save & Publish + agent ZIP re-uploaded) and want a clean signal that the change works for a real user in M365 Copilot.

You are NOT in Phase 5 when:

- You haven't yet re-uploaded the agent ZIP → [Phase 4](phase-4-publish.md).
- The tool runs but the widget renders wrong / fields missing → [Phase 6](phase-6-debug.md) (compare tool JSON vs widget reads).
- The tool was supposed to write to Dataverse and you want to confirm the row actually landed → [Phase 7](phase-7-verify.md).

---

## Test from a FRESH chat conversation — non-negotiable

The single most important rule in Phase 5: **start a brand-new chat conversation in M365 Copilot before every test cycle.**

M365 Copilot aggressively caches widget HTML, tool descriptions, and even agent manifest snapshots per-conversation. Reusing the same conversation will frequently serve you stale artefacts even though Dataverse and Teams Admin Center both contain the new versions — leading you to debug fixes you've already shipped.

| Action | Busts the cache reliably? |
|---|---|
| `location.reload()` on M365 Copilot page | ❌ No |
| Closing and re-opening the widget | ❌ No |
| Re-prompting the agent in the same conversation | ❌ No |
| Waiting a few minutes | ❌ Sometimes (not reliable) |
| Hard refresh (`Ctrl+Shift+R`) | ❌ No |
| `?cb=…` URL params on the agent URL | ❌ No |
| **New chat conversation** (+ re-invoke the tool by typing a real prompt) | ✅ Yes (reliable) |
| **Remove + re-add the agent** in M365 Copilot | ✅ Yes (forces manifest re-pull) |

**Conventions for picking the right cache-bust:**

| What you just changed | Minimum required to see it |
|---|---|
| Widget HTML/CSS only (Dataverse PATCH) | New chat conversation |
| Tool prompt body (Phase 1) — Save & Published | New chat conversation |
| KS pill binding (Phase 2) — Save & Published | New chat conversation |
| Agent manifest / tool list / instructions (Phase 4) | Remove + re-add the agent, then new chat |
| Tool fullname renamed | Remove + re-add the agent |

To **verify** the fresh load:

- Open Playwright snapshot and confirm the widget iframe's `ref` prefix changed (e.g. `f248` → `f250`).
- The widget's activity log should start empty.
- If you have a version string baked into the widget, confirm the new version renders.

See also: [Phase 3 cache rules](phase-3-widget.md#widget-cache-behavior--full-rules) — covers the same table with widget-author context.

---

## Three test scenarios — run all three

A working tool needs to pass three scenarios. Skipping any of them leaves a class of failure unverified.

### 1. Happy path

A prompt where the tool will succeed cleanly. The simplest test of "does the basic plumbing work."

Pattern:

> Triage all issues for project PRJ-01000.

Expected:

- Agent recognises the intent → calls the tool with the correct input parameter.
- KS pill resolves the project to one row (or relevant set).
- Prompt produces well-shaped JSON.
- Widget renders correctly: header populated, list populated, no console errors that affect rendering.

### 2. Empty-input fallback

A prompt that omits the required input parameter. Tests whether [Phase 1 paragraph [2]'s REQUIRED-input rule](phase-1-prompt.md#required-paragraph-structure) and the empty-result fallback are firing — or whether the prompt is leaking a stub response.

Pattern:

> Triage issues.

Expected:

- Agent either asks "Which project?" (because the manifest instructions told it to — preferred), OR the tool fires with empty input and the prompt's empty-input fallback produces a friendly "I need a project number" JSON response.
- Widget renders the empty-state branch (no stub data, no hallucinated record).

If the widget renders a fake/stub project, return to [Phase 1](phase-1-prompt.md).

### 3. Bogus-identifier (grounding-empty) test

A prompt with a real-looking but non-existent identifier. Tests whether the empty-result-from-knowledge-source fallback fires.

Pattern:

> Triage all issues for project PRJ-99999.

Expected:

- Agent calls the tool with `ProjectIdentifier = "PRJ-99999"`.
- KS pill returns zero rows.
- Prompt's empty-result fallback paragraph [12] produces a friendly "no project found" JSON.
- Widget renders the empty-state branch.

If the widget renders a hallucinated project (or the agent text answer claims a real project), the prompt is missing the empty-result fallback paragraph — return to [Phase 1 paragraph [12]](phase-1-prompt.md#required-paragraph-structure).

---

## The "Show inline" button is misleading

If your widget auto-fullscreens via `requestDisplayMode({ mode: 'fullscreen' })`, the chat message in M365 Copilot will show a **"Show inline"** button when the user closes the side panel.

**The label is misleading.** "Show inline" does NOT render the widget inline in the chat stream as a compact card. It **toggles the side panel back open** — identical to the original fullscreen behaviour.

UX implication: don't write user-facing docs that say "click Show inline to see a compact view" — that's not what it does. If you've implemented the [Phase 3 sticky-collapse pattern](phase-3-widget.md#2-auto-fullscreen--sticky-collapse-re-expand-loop-prevention), the user can use this button to re-open the panel without triggering the re-expand loop.

---

## Browser console noise to ignore

M365 Copilot's chrome generates a handful of console errors that are unrelated to your tool. Don't waste time chasing them:

| Error | Source | Action |
|---|---|---|
| CSP `Trusted Types` violations on `authPrivate.*` URLs | M365 auth iframe | Ignore |
| React error `#421` (hydration mismatch) on chat surface | M365 Copilot chat shell | Ignore |
| `Loading chunk … failed` for `assets-cdn.…` URLs | Sporadic CDN hiccups | Ignore — usually self-recovers |
| Permissions Policy: `clipboard-write` blocked | Expected — widget iframe blocks clipboard | Not a bug — see [Phase 3 Security](phase-3-widget.md#clipboard-api-is-blocked) |

**Source of truth is Dataverse persistence**, not console cleanliness. Run [Phase 7](phase-7-verify.md) read queries to confirm reality.

What's NOT noise:

- Errors thrown from inside the widget script block (uncaught exceptions in your code)
- `App is not a constructor` — wrong import style ([Phase 3 Importing App](phase-3-widget.md#importing-app))
- 4xx / 5xx network requests to `mcpresourcecontent`, `appagents`, or anything under your environment domain

---

## Network trace expectations — what you WON'T see

`mcp_playwright_browser_network_requests` (and Chrome DevTools' Network tab) will **not** show:

- Any MCP tool call from M365 to your Power Apps Custom MCP App
- The Dataverse Web API calls your tool prompt makes
- The widget HTML fetch from `mcpresourcecontent` (after the initial conversation cache)

These all happen **server-side** between M365's substrate and Power Platform — they never traverse the browser. If you're trying to debug "did the tool actually run?" via the network tab, you're in the wrong place. Open Developer Mode → Activity panel instead → [Phase 6](phase-6-debug.md).

---

## Phase 5 troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Just deployed; widget still shows old text/behaviour | Conversation cache | Start a new chat conversation; verify iframe `ref` prefix changed |
| Just changed agent manifest; agent still calls the old tool | Agent manifest cache | Remove + re-add the agent in M365 Copilot, then start a new conversation |
| Empty-input prompt returns a fake/stub project record | Prompt missing REQUIRED-input rule or empty-input fallback | [Phase 1 paragraph [2]](phase-1-prompt.md#required-paragraph-structure) — add the REQUIRED-input declaration |
| Bogus-identifier prompt returns a hallucinated real project | Prompt missing empty-result-from-knowledge-source fallback | [Phase 1 paragraph [12]](phase-1-prompt.md#required-paragraph-structure) |
| Widget renders but specific fields are missing | Prompt's JSON shape uses different field names than the widget reads | [Phase 6](phase-6-debug.md) — compare tool JSON with widget's `sc.*` reads |
| Agent generates an illustration instead of calling the tool | GraphicArt routing | [Phase 4 Step 5](phase-4-publish.md#step-5--prevent-graphicart-from-drawing-instead-of-calling-the-tool) |
| Browser network trace shows no MCP calls | Expected — calls are server-side | Use Developer Mode → Activity panel in [Phase 6](phase-6-debug.md) |
| "Show inline" button doesn't render the widget inline | Misleading label — toggles side panel | UX note only; if you have an auto-fullscreen loop, prevent it via [Phase 3 §2](phase-3-widget.md#2-auto-fullscreen--sticky-collapse-re-expand-loop-prevention) |
| Console errors on `authPrivate.*` and React `#421` | M365 chrome noise | Ignore — verify via Dataverse instead |

---

## What's next

- The tool is being called but the widget rendering is wrong → diagnose with Developer Mode → [phase-6-debug.md](phase-6-debug.md)
- The widget renders fine but Dataverse writes don't seem to land → verify directly → [phase-7-verify.md](phase-7-verify.md)
- Everything works → you're done. If you change anything later, restart from the appropriate phase.
