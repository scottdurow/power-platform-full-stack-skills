# Phase 1 — Author the tool prompt (Lexical editor)

> **Reference for:** The [`power-apps-declarative-agent`](../SKILL.md) skill.
>
> **What this covers:** Writing the natural-language tool prompt inside the PA Studio **Modify** dialog (Lexical rich-text editor), the paragraph structure that keeps the model honest, the Save & Publish "exact selectors" dance, and the Lexical-editor internals you need when automating prompt edits via Playwright. Everything verified in production against live Power Apps Custom MCP App tools (May–June 2026).
>
> **Before you start:** [Phase 0](phase-0-architecture.md) must be done. If your grounding strategy is "pre-compute via Dataverse prompt column + `load_data` in widget", the prompt body you author here is intentionally tiny (small scorecard only) — the widget does the heavy lifting. If you skipped Phase 0 and your tool routinely deals with > 30 result rows or related records, stop and re-read Phase 0 — prompt-driven KS grounding will silently truncate.

---

## The tool prompt — what it actually is

The tool prompt is a **Lexical rich-text document** edited inside the **Modify** dialog of the tool in Power Apps Studio. It is a sequence of paragraphs interleaved with two kinds of pills:

- **Input parameter pills** — references to the tool's declared inputs (`ProjectIdentifier`, etc.)
- **Knowledge-source attribute pills** — references to columns of the Dataverse table the tool is grounded on (Phase 2 wires these up)

The prompt body is NOT visible to the declarative agent — the agent only sees the tool's `description` and decides whether to invoke based on that. But the prompt body decides what data is fetched, how it's filtered, and what JSON shape comes back to the widget. **The prompt is the contract between the agent and the widget.**

---

## Required paragraph structure

```
[1]  Intro: one sentence stating what the tool does.
[2]  Input declaration: "The <ParamName> input pill is REQUIRED…"
[3]  Knowledge source pills: list the attributes the tool will read.
[4]  Input validation + fallback rule.
[5]  Knowledge use rule + filter rule (only state filters, NOT the
     project-number filter — that is automatic).
[6]  Sort + take N.
[7]  Capture fields.
[8]  Scoring signals (A–E or as appropriate).
[9]  Output mapping (e.g. severity label → int code).
[10] Tie-break + confidence statement.
[11] Strict JSON output shape (the `sc.*` that the widget consumes).
[12] Empty-result fallback (return empty buckets, do NOT call KS).
```

You can compress or expand this for simpler tools, but paragraphs [2], [11], and [12] are non-negotiable — they're what makes the difference between a tool that works once and a tool that works every time.

---

## Hard-won authoring rules

- **Mandate the input.** Never allow the tool to be called without its primary identifier. Example:
  > "The `ProjectIdentifier` input is REQUIRED and MUST be a Zava Construction project number in the form PRJ-#### (e.g. PRJ-00002)."
- **Push input validation upstream.** Add a sentence: "The calling agent MUST resolve the project number before invoking this tool." This puts the burden on the declarative agent (Phase 4 wires this up), not the tool.
- **Do NOT duplicate the grounding filter.** If your knowledge source pill binds attribute "Project #" to `ProjectIdentifier`, the filter is automatic. Adding "filter where project number = ProjectIdentifier" in the prompt is redundant and frequently makes the model second-guess and add wrong filters. Remove these instructions.
- **Do keep state filters in the prompt** (e.g. `statecode = 0`, `severity IS NULL`) — these are not part of the auto-filter.
- **Strict JSON shape is the contract with the widget.** Spell out every field, in order, with example values. The widget reads `sc.projectName`, `sc.issues[].severityLabel`, etc.; if the prompt drifts, the widget breaks silently.
- **Always include an empty-result fallback paragraph.** Example:
  > "If `ProjectIdentifier` is missing or not a valid PRJ-#### number, do NOT call the knowledge source; instead return `totalUntriaged: 0`, empty buckets, empty issues array, and `projectName: 'Unspecified'`."
  Without this the model will hallucinate a "demo" project on empty input.
- **Severity / picklist mapping.** Map labels to int option-set codes inside the prompt so the HITL writes (Phase 3) and the widget option-set arrays stay aligned: `Critical=100000000`, `High=100000001`, `Medium=100000002`, `Low=100000003` — adjust per environment.

---

## Editing the prompt safely in the browser

The Modify dialog is fragile. Follow this exact pattern:

1. Open Power Apps Studio for the app:
   `https://make.preview.powerapps.com/e/<env>/s/00000001-0000-0000-0001-00000000009b/app/edit/<appId>`
2. Open the tool's overflow menu and click **Edit** to open Modify.
3. Make edits paragraph-by-paragraph using text-based locators only.
4. **NEVER press `Escape`** while the Modify dialog has focus — it silently closes the dialog and discards unsaved edits. Click outside / use a Save action instead.
5. To delete a paragraph, click into it, select to end of paragraph, then Backspace. Do not bulk-select.
6. After every meaningful edit, snapshot the paragraph refs (Lexical assigns stable `eXXXX` IDs) so you can rebind if the dialog reloads.

---

## Save & Publish (no Escape, exact selectors)

After closing the Modify dialog:

1. Dismiss the success toast without using Escape (click the X).
2. Click the top-bar menu item with `aria-label="Save and Publish"` (role `menuitem`).
3. Verify the **Save** menu item now reports `aria-disabled="true"` — this confirms the publish committed and there are no unsaved changes.
4. If the Save button stays enabled, the publish failed silently — reopen Modify, check the paragraphs survived, retry.

---

## Lexical editor internals (for automation)

If you're automating prompt edits via Playwright, CI/CD, or an agentic workflow, the Lexical editor has several non-obvious mechanics that will silently break naive interactions.

### Programmatic Lexical edits

`mcp_playwright_browser_type` calls `fill()` under the hood, which **destroys Lexical state** — pills disappear, formatting drops, the dialog enters an inconsistent state. Use the Lexical API directly:

```js
const ce = document.querySelector('[aria-label="Prompt editor input"]');
ce.__lexicalEditor.update(() => node.setTextContent(...));
```

### Adding Dataverse knowledge-source columns as pills

The PA Studio "Add content → Dataverse" picker is multi-step and has a **commit step that is easy to miss**:

1. Focus editor: `document.querySelector('[aria-label="Prompt editor input"]').focus()`
2. Click `#prompt-designer-editor-__add-button`
3. Click **"Dataverse"** → table list appears
4. Click a table → column list opens
5. Columns are `role="menuitemcheckbox"` — clicking toggles `aria-checked`
6. **Click the "Add" button** (exactly text "Add", NOT "Add content") — without this, selections are discarded
7. "Filter knowledge" popover appears → choose "No filter" or "Filter attribute" (Phase 2)
8. Click "Close" → KS pills appear inline

**Critical:** Selections DO NOT persist if you close the picker before clicking Add.

### Save creates NEW config rows (not in-place updates)

Each Save creates a NEW `msdyn_aiconfigurations` row. The old record stays unchanged. To verify a save programmatically, query by `$orderby=createdon desc&$top=1` filtered to `_msdyn_aimodelid_value` — NEVER check the previously-known config ID.

### "Update tool" stays disabled after programmatic edits

Programmatic Lexical mutations alone don't enable the "Update tool" button. Press space + click Test first to wake up the dirty-state tracker.

### Dismiss tutorial / callout overlays

PA Studio occasionally surfaces TeachingBubbles and Callout overlays that block automation:

```js
// TeachingBubble
document.querySelector('.ms-TeachingBubble-closebutton')?.click();

// "Add page" Callout
const cb = document.querySelector('.ms-Callout');
if (cb) cb.closest('.ms-Layer')?.remove();
```

---

## Phase 1 troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| PA Studio Save & Publish appears to succeed but old prompt still runs | Save button still enabled = publish didn't commit | Reopen Modify, re-save, verify `aria-disabled="true"` on the Save menu item |
| New `aiconfigurations` row created but the tool keeps using the old one | Each Save creates a NEW config row, the old one stays bound | Query `msdyn_aiconfigurations` by `$orderby=createdon desc&$top=1` filtered to `_msdyn_aimodelid_value` |
| Widget renders with stub/empty fields | Prompt allowed empty input; no fallback paragraph | Add REQUIRED-input declaration in paragraph [2] AND empty-result fallback paragraph [12] |
| Model hallucinates "demo" values on empty input | Missing paragraph [12] empty-result fallback | Add: "If `<input>` is missing… return `totalUntriaged: 0`, empty buckets, `projectName: 'Unspecified'`" |
| Wrong filter applied (project filter duplicated) | Prompt has explicit filter AND grounding pill binds same column | Remove the explicit filter from the prompt — grounding filter is automatic ([Phase 2](phase-2-grounding.md)) |
| Pills disappear during automated editing | Used `fill()` / `mcp_playwright_browser_type` which destroys Lexical state | Use `__lexicalEditor.update()` API directly |
| Columns added but not visible after closing picker | Skipped the "Add" commit step | Click the **"Add"** button (exact text) inside the picker BEFORE closing |
| Tool description changed but agent still uses old one | Description on the tool is read by the agent only at agent-zip upload time | After changing description, repeat [Phase 4](phase-4-publish.md) republish |

---

## What's next

Once the prompt body is published successfully (Save button `aria-disabled="true"`):

- Wire the **Dataverse knowledge source pill** → [phase-2-grounding.md](phase-2-grounding.md)
- Generate or update the **widget HTML** → [phase-3-widget.md](phase-3-widget.md)
- Update the **declarative agent manifest** so M365 routes to this tool → [phase-4-publish.md](phase-4-publish.md)
