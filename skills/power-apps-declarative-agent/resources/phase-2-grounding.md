# Phase 2 — Wire the Dataverse knowledge source

> **Reference for:** The [`power-apps-declarative-agent`](../SKILL.md) skill.
>
> **What this covers:** Attaching a Dataverse knowledge source (KS) pill to the tool, binding its filter to a tool input parameter, and the PA Studio UI quirks that silently drop the binding if you do the steps in the wrong order. Knowledge-source pills are what makes "grounding" actually work — they're the bridge between the natural-language prompt and the real Dataverse data.
>
> **Before you start:** [Phase 0](phase-0-architecture.md) determines whether this phase even applies. If you chose Strategy B (pre-compute via prompt column + widget-side `load_data`), you may have NO KS pill on the prompt at all — the widget fetches the data via `callServerTool({ name: 'load_data' })` and the prompt only returns a small scorecard. This phase is mostly for Strategy A (prompt-driven KS pill, ≤ 30 default / 1000 max records).

---

## Record-cap reminder

The **Settings tab** of the prompt has a record cap that defaults to **30** rows returned to the prompt body and maxes out at **1000**. If your KS pill returns more rows than the cap, the prompt silently sees a slice and the JSON output is wrong but plausible. Either:

- Raise the cap in Settings (up to 1000) if the real-world result set fits, **or**
- Switch to [Strategy B](phase-0-architecture.md#strategy-b--pre-computed-grounding-the-complex-case) — pre-compute per-record AI judgement in a Dataverse prompt column and let the widget fetch via `load_data`.

The cap is per-KS-pill. Verify it explicitly before going to Phase 5 — silent truncation is one of the most common "the tool works in dev but is wrong in prod" causes.

---

## What a knowledge source pill is

A knowledge source pill on an MCP tool tells the platform: "when this tool runs, fetch rows from Dataverse table X, filtered by attribute Y matching tool input parameter Z, and expose columns A/B/C as pills the prompt can reference." It is the **only** way the prompt body gets access to live Dataverse data — without a KS pill, the prompt is operating on no data and the model will hallucinate.

The filter is applied **automatically** by the platform before the prompt runs. The prompt body must NOT duplicate this filter (see [Phase 1 hard-won rules](phase-1-prompt.md#hard-won-authoring-rules)).

---

## KS pill configuration

| Setting | What it does | Example |
|---|---|---|
| **Table** | The Dataverse table the tool queries | `zava_issue` |
| **Display name** | Friendly name shown in the pill | `Project (Issue)` |
| **Filter attribute** | The column the platform filters on | `Project #` |
| **Filter input** | The tool input parameter bound to the filter | `ProjectIdentifier` |
| **Attributes (pills)** | Every column the prompt body references | `Title`, `Severity`, `Status`, `Reported date`, … |

---

## Wiring rules

- **The filter binding is case-sensitive and exact** — `Project #` must match the column's **display name** as Dataverse exposes it. A trailing space, casing difference, or special character will silently break the binding.
- **The filter is applied automatically** by the platform. The prompt body must NOT add a redundant filter instruction (see [Phase 1](phase-1-prompt.md)).
- **If the knowledge source returns nothing, the empty-result fallback fires** (paragraph [12] in the prompt structure). Verify by testing the tool with a deliberately bogus identifier — you should get the fallback JSON, not an error.
- **Only attributes added as pills are readable by the prompt.** If the prompt body references a field that has no pill, the model will hallucinate the value instead of failing loudly.
- **Add pills via the picker, not by typing column names.** Typing names into the editor creates plain text, not a pill — and plain text is not a Dataverse reference.

---

## The PA Studio filter UI quirk — "Add value" disabled

You'll bind the filter via the "Filter knowledge" popover that appears after adding columns. The popover lets you choose:

- **No filter** — the KS returns all rows of the table (rare; only useful for small reference tables)
- **Filter attribute** — bind a column to a static value or a tool input parameter

For **dynamic input-parameter binding**, the workflow is counterintuitive:

1. Open the Filter knowledge popover.
2. Choose **Filter attribute** and pick the column (e.g. `Project #`).
3. A textbox appears for the filter value. **Leave it empty.**
4. Click **"Add value"** — it is enabled ONLY when the textbox is empty.
5. The "Add dynamic value" picker opens showing the tool's input parameters.
6. Select the parameter (e.g. `ProjectIdentifier`) to create the dynamic binding.

If you type a value first and then click "Add value", the button is greyed out — you cannot bind to a parameter once there's a literal value in the textbox.

---

## The Test step matters — bindings get silently dropped

Even after binding the filter correctly, the change can be **silently dropped on Save and Publish** if you don't click **Test** with matching sample data first. The Test step appears to validate and "lock in" the filter configuration. Without it, Update Tool may accept the change visually but not persist it to the underlying `aiconfiguration` row.

**Always:** after binding the filter → run **Test** with a real input value → confirm the test returns data → THEN click **Update tool**, close Modify, and Save and Publish.

---

## Verification — did the binding actually take?

After Save and Publish, verify the KS binding survived:

1. Reopen the Modify dialog.
2. Confirm the column pills are present.
3. Confirm the filter shows the parameter binding (not a literal value, not "No filter").
4. Run a quick functional test from M365 Copilot ([Phase 5](phase-5-test.md)) with:
   - A **real** identifier → should return matching rows.
   - A **bogus** identifier → should hit the empty-result fallback (paragraph [12]), not an error.

If the bogus-identifier case returns an error or a hallucinated record, the empty-result fallback is missing from the prompt — re-do [Phase 1 paragraph 12](phase-1-prompt.md#required-paragraph-structure).

---

## Phase 2 troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Tool called but knowledge source returns nothing | Filter binding wrong, or input doesn't match column type | Re-bind in pill UI; verify column display name exactly matches `Project #` (or whatever); verify input parameter type aligns |
| "Add value" button is greyed out | Textbox has a literal value in it | Clear the textbox FIRST, then click "Add value" with it empty |
| Filter binding lost after Save and Publish | Skipped the Test step | Re-bind → click **Test** with real sample data → confirm test returns rows → THEN Update tool + Save and Publish |
| Prompt references a field but the value is wrong/hallucinated | Field has no KS pill | Open Modify → add the column to the picker → click **Add** to commit |
| Filter binding case-sensitive failure | Column display name has a different case/space than what you typed | Use the picker to pick the column instead of typing — picker uses Dataverse-canonical names |
| Bogus-identifier test returns a real record | Empty-result fallback paragraph missing from prompt | Add paragraph [12] in [Phase 1](phase-1-prompt.md#required-paragraph-structure) |

---

## What's next

Once the KS pill is wired, tested, and the filter binding survives Save and Publish:

- Generate or update the **widget HTML** that consumes the JSON the prompt produces → [phase-3-widget.md](phase-3-widget.md)
- Update the **declarative agent manifest** so M365 routes to this tool → [phase-4-publish.md](phase-4-publish.md)
