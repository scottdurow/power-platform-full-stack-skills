# Phase 6 — Debug with Developer Mode

> **Reference for:** The [`power-apps-declarative-agent`](../SKILL.md) skill.
>
> **What this covers:** When the tool seems broken in M365 Copilot — empty widget, wrong fields, tool never fires, agent goes off-script — this is the one phase that gives you ground truth. M365 Copilot's **Developer Mode** exposes the actual tool I/O via an Activity panel. The browser network tab will NOT show MCP calls (they're server-side substrate), so this panel is your only window into what's actually happening between the agent and your tool.

---

## When you're in Phase 6

You're in Phase 6 when:

- The widget renders but specific fields are blank, malformed, or hallucinated.
- The widget never renders — the agent answers with prose instead.
- The tool was supposed to fire but didn't, and you can't tell why.
- A test scenario from [Phase 5](phase-5-test.md) failed and you need to see what the tool actually returned.
- You suspect the agent is calling the tool with wrong/missing arguments.

You are NOT in Phase 6 when:

- You haven't yet pushed your latest changes to M365 → [Phase 4](phase-4-publish.md).
- You're trying to verify a Dataverse write happened (CREATE/UPDATE) → [Phase 7](phase-7-verify.md).
- You're trying to test a freshly-deployed change but seeing stale behaviour → [Phase 5 cache rules](phase-5-test.md#test-from-a-fresh-chat-conversation--non-negotiable).

---

## Enable Developer Mode

In M365 Copilot:

1. Click the **settings cog** in the top-right.
2. Toggle **Developer mode** to **On**.
3. The chat surface now shows an **Activity panel** alongside each conversation turn.

The Activity panel shows, for every turn:

- Which tool(s) the agent decided to call.
- The exact arguments passed (parameter names + values).
- The JSON the tool returned.
- Any errors that fired during tool execution.

This is the **only** place to see the real tool I/O without instrumenting the tool prompt itself.

---

## The four diagnostic questions

Walk these in order. Each one narrows the failure to a different phase.

### Q1 — Did the agent call the tool at all?

Open the Activity panel for the failing conversation turn. Look for a tool invocation matching your tool's fullname.

- ✅ **Tool was called** → continue to Q2.
- ❌ **No tool call** → the agent didn't decide to invoke your tool. Two possible causes:
  - **Manifest issue** (most common): the declarative agent's instructions don't tell it WHEN to call this tool, or describe the trigger ambiguously. Return to [Phase 4 Step 3](phase-4-publish.md#step-3--update-the-declarative-agent-manifest).
  - **GraphicArt routing**: the agent generated an image instead. Return to [Phase 4 Step 5](phase-4-publish.md#step-5--prevent-graphicart-from-drawing-instead-of-calling-the-tool).
  - **Stale agent**: M365 is using a cached manifest from before your re-upload. Remove + re-add the agent in M365 Copilot — [Phase 5 cache rules](phase-5-test.md#test-from-a-fresh-chat-conversation--non-negotiable).

### Q2 — Were the arguments correct?

In the Activity panel, expand the tool call and inspect the arguments object.

- ✅ **Arguments match what the user said** → continue to Q3.
- ❌ **Empty arguments** → the agent called the tool with no input. Either tighten the manifest instructions ([Phase 4 Step 3](phase-4-publish.md#step-3--update-the-declarative-agent-manifest)) so it derives the input, OR ensure the tool prompt enforces the empty-input fallback ([Phase 1 paragraph [2]](phase-1-prompt.md#required-paragraph-structure)).
- ❌ **Wrong/hallucinated input** (e.g. agent invented a project number) → manifest is too vague about HOW to derive the input from conversation. Return to [Phase 4 Step 3](phase-4-publish.md#step-3--update-the-declarative-agent-manifest).

### Q3 — Did the tool return data?

In the Activity panel, look at the tool's JSON return value.

- ✅ **JSON looks well-formed and complete** → continue to Q4.
- ❌ **JSON has empty/null fields the widget needs** → either:
  - The KS pill didn't bind the columns referenced by the prompt. Return to [Phase 2](phase-2-grounding.md).
  - The prompt's JSON output section uses field names that don't match the grounded data. Edit the prompt's JSON shape in [Phase 1](phase-1-prompt.md).
- ❌ **JSON is the empty-result/empty-input fallback shape** → the prompt fallback fired, which means input was missing or KS returned zero rows. Whether this is the bug depends on what was tested:
  - If you tested with a real project number → KS binding is broken ([Phase 2](phase-2-grounding.md)).
  - If you tested with an empty/bogus input → this is the correct behaviour ([Phase 5 test scenarios](phase-5-test.md#three-test-scenarios--run-all-three)).
- ❌ **Tool errored** → read the error message in the panel. Common: Dataverse timeout (retry), permission denied (security role), malformed FetchXml (review the prompt's data-fetch section).

### Q4 — Did the widget receive what the tool returned?

The widget reads from `result.structuredContent` (see [Phase 3 Receiving tool data](phase-3-widget.md#receiving-tool-data)). If the tool's Activity-panel JSON is correct but the widget shows blank fields, the bug is in the widget's data binding.

**Compare side-by-side:**

| Activity panel | Widget code |
|---|---|
| `{ "sc": { "projectName": "Riverside Plaza" } }` | `sc.project_name` ← typo, undefined |
| `{ "sc": { "issues": [...] } }` | `data.issueList` ← wrong path |
| `{ "sc": { "severity": "High" } }` | `sc.severity` ← matches ✅ |

A single field rename in the prompt's JSON output section silently breaks every widget read that references the old name. There's no compile-time error — the widget renders with `undefined` substituted in.

To find the mismatch:

1. Copy the tool's JSON from the Activity panel.
2. Open the widget HTML and search for every `sc.` or `data.` reference.
3. Confirm each reference exists in the JSON.

For AI-Builder-prompt-backed tools that return data in `result.content[0].text` instead of `structuredContent`, see [Phase 3 Receiving tool data](phase-3-widget.md#receiving-tool-data).

---

## Why the browser network tab is empty

You may instinctively reach for Chrome DevTools → Network to see "the call from M365 to my tool." It will NOT be there. All MCP traffic from M365 → Power Apps Custom MCP App is server-side substrate. The browser:

- Renders the chat UI
- Loads the widget HTML iframe (once per cached conversation)
- Sends user-turn messages to M365
- Receives agent responses

Everything else (tool dispatch, tool execution, Dataverse Web API calls the tool makes) is server-to-server. Use the Activity panel.

`mcp_playwright_browser_network_requests` quirks (if you're automating):

- Schema requires `static: true|false` (boolean). Combining `filter` with `onlyMostRecent` is rejected.
- Useful only for surfacing M365 chrome failures — never shows MCP calls.

---

## When the Activity panel itself is broken

Rare but happens:

- **Panel says "No activity"** for a turn that visibly produced output → the agent answered without calling any MCP tool. This is itself the diagnosis (return to Q1 — manifest issue).
- **Panel is missing entirely after enabling Developer Mode** → toggle Developer Mode off, refresh, toggle on. Sometimes M365 needs a chat restart to register the toggle.
- **Activity timestamps are out of order** → cosmetic; trust the call/return JSON, not the rendering order.

---

## Diagnostic: expose `app` on `window` for live widget poking

If you need to inspect or call MCP tools live from the widget's iframe console (Playwright `browser_evaluate` or DevTools console), temporarily add this line to the widget after `await app.connect()`:

```js
window.__app = app;
```

This exposes the `app` object so you can call `window.__app.callServerTool(...)` or `window.__app.sendMessage(...)` directly from the console. The MCP App SDK's `app` is closure-scoped by default.

**Remove after debugging** — leaving it in production is a minor information leak.

See [Phase 3 Playwright workarounds](phase-3-widget.md#playwright-workarounds-for-nested-widget-iframes).

---

## Phase 6 troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Activity panel says "No activity" | Agent never called the tool | Q1 — fix manifest instructions in [Phase 4](phase-4-publish.md#step-3--update-the-declarative-agent-manifest) |
| Tool called with empty arguments | Manifest doesn't specify HOW to derive input | Q2 — tighten manifest instructions |
| Tool called with wrong/hallucinated input | Manifest is ambiguous about input derivation | Q2 — give explicit "derive from X in conversation" instruction |
| Tool returned JSON but widget shows blank fields | Field-name mismatch between tool JSON and widget reads | Q4 — diff side-by-side and fix one or the other |
| Tool returned data but widget shows empty state | AI-Builder-prompt tool — data is in `content[0].text`, not `structuredContent` | [Phase 3 Receiving tool data](phase-3-widget.md#receiving-tool-data) — add the content-text fallback |
| Tool returned empty-result fallback JSON for a real identifier | KS binding wrong | [Phase 2](phase-2-grounding.md) — re-bind the KS filter |
| Network tab shows zero requests to your Custom MCP App | Expected — MCP traffic is server-side | Use the Activity panel instead |
| Activity panel missing after enabling Developer Mode | M365 needs a refresh | Toggle Developer Mode off, reload, toggle on |

---

## What's next

Once you've identified the failing layer:

- Tool prompt or JSON shape is the bug → [phase-1-prompt.md](phase-1-prompt.md)
- KS grounding is the bug → [phase-2-grounding.md](phase-2-grounding.md)
- Widget data binding or rendering is the bug → [phase-3-widget.md](phase-3-widget.md)
- Manifest / agent routing is the bug → [phase-4-publish.md](phase-4-publish.md)

After the fix, re-run the failing scenario from a fresh chat → [phase-5-test.md](phase-5-test.md).

If the widget triggered a Dataverse write (CREATE / UPDATE) and you want to confirm the row actually landed with the right values → [phase-7-verify.md](phase-7-verify.md).
