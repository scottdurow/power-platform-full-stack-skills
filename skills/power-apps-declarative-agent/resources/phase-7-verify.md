# Phase 7 — Verify Dataverse persistence

> **Reference for:** The [`power-apps-declarative-agent`](../SKILL.md) skill.
>
> **What this covers:** The post-test check that confirms changes actually landed in Dataverse — not just that the widget *said* they did. CREATE flows can succeed visually but persist the wrong values. UPDATE flows can silently no-op. AI Builder prompt config rows can be replaced rather than updated, leaving the old binding live. This phase queries Dataverse directly to make the test results unambiguous.

---

## When you're in Phase 7

You're in Phase 7 when:

- A widget HITL flow (`_save_record`) just ran for a CREATE or UPDATE.
- A prompt change ([Phase 1](phase-1-prompt.md)) was Saved and Published and you want to confirm the new `msdyn_aiconfigurations` row is what's actually being used.
- A `mcpresourcecontent` PATCH ([Phase 3](phase-3-widget.md#deploying-widget-html--dataverse-patch)) completed and you want to confirm the bytes that landed in Dataverse match what's on disk.
- Test results in M365 Copilot look correct but you don't trust the optimistic UI.

You are NOT in Phase 7 when:

- You're still trying to figure out why the agent didn't call the tool → [Phase 6](phase-6-debug.md).
- You're still debugging the widget rendering itself → [Phase 6](phase-6-debug.md).

---

## The rule: optimistic UI is not proof

A widget's HITL form can show a success toast even though:

- The agent payload included a hallucinated record GUID that resolved to nothing — the save silently no-op'd (see [Phase 3 — never trust agent GUIDs](phase-3-widget.md#why-not-trust-agent-guids)).
- The `_save_record` payload had `value` and `userValue` populated but the value the user actually picked went into a field the server ignored.
- A picklist label was stored where the integer code was expected (string `"High"` vs integer `100000001`).
- A required field defaulted to a system value the user didn't intend.

The only definitive answer is a direct Dataverse query.

---

## Verify a CREATE / UPDATE landed

Use the Dataverse MCP server's `mcp_microsoft_dat_read_query` tool to issue a direct read against the table.

### Single-record verification (CREATE)

```
mcp_microsoft_dat_read_query({
  querytext: "SELECT zava_issueid, zava_name, zava_severity, zava_issuestatus,
                     _zava_project_value, createdon
              FROM zava_issue
              WHERE zava_issueid = '<newGuid from _save_record response>'"
})
```

Check:

- The row exists.
- Every field has the value the user entered.
- Picklist columns hold the **integer code** (e.g. `100000001`), NOT a label string.
- Lookup `_value` columns hold the GUID, not a name.
- `createdon` is within seconds of when you clicked Save.

### Bulk verification (UPDATE batch)

```
mcp_microsoft_dat_read_query({
  querytext: "SELECT zava_issueid, zava_issuenumber, zava_severity, modifiedon
              FROM zava_issue
              WHERE zava_issueid IN ('<guid1>', '<guid2>', '<guid3>')"
})
```

For each row, confirm:

- `zava_severity` matches what the widget sent (option-set integer).
- `modifiedon` is recent.

---

## Option-set integer reference

Picklist columns store integers, but every layer of the stack uses different representations. Match what `_save_record` sent (an integer) against what Dataverse has stored (an integer) — labels are surface presentation only.

| Layer | Severity = "High" |
|---|---|
| User in chat | `"High"` (string label) |
| Agent prompt JSON | `"High"` (string label) |
| Widget HITL form | `100000001` (integer code in `fieldDecisions[].finalValue`) |
| `_save_record` request body | `100000001` (integer) |
| Dataverse storage | `100000001` (integer) |
| Web API `$select=zava_severity` (no `FormattedValue`) | `100000001` |
| Web API with `Prefer: odata.include-annotations="*"` | `100000001` + `@OData.Community.Display.V1.FormattedValue: "High"` |

If a query returns `100000099` (a value not in your defined option set), you have an option-set hole — see [Phase 3 §3 Option-set exhaustiveness](phase-3-widget.md#3-option-set-lookup-arrays-must-be-exhaustive).

---

## Verify a prompt Save & Publish committed

Every Save in PA Studio creates a **NEW** `msdyn_aiconfigurations` row — the old one stays. To confirm the active config matches your latest edit, do not check the previously-known config GUID; query for the newest row for that model:

```
mcp_microsoft_dat_read_query({
  querytext: "SELECT TOP 1 msdyn_aiconfigurationid, msdyn_name, _msdyn_aimodelid_value,
                          createdon, statecode
              FROM msdyn_aiconfigurations
              WHERE _msdyn_aimodelid_value = '<your AI model GUID>'
              ORDER BY createdon DESC"
})
```

Check:

- `createdon` is within seconds of when you clicked Save.
- `statecode` = `0` (Active).
- If `statecode` ≠ `0`, the row exists but isn't being used — Publish didn't commit. Reopen Modify in PA Studio, re-save, and verify the Save button shows `aria-disabled="true"` after the save.

---

## Verify a `mcpresourcecontent` PATCH landed

After running the PowerShell PATCH from [Phase 3 deployment](phase-3-widget.md#deploying-widget-html--dataverse-patch), confirm the bytes:

```powershell
$resp = Invoke-WebRequest -UseBasicParsing `
  -Uri "$dvUrl/api/data/v9.2/mcpresourcecontents($id)?`$select=text" `
  -Headers $headers

# Length check
$resp.Content.Length

# UTF-8 byte-level decode (avoid Windows-1252 misdecode)
$utf8 = [System.Text.Encoding]::UTF8.GetString($resp.RawContentStream.ToArray())
$utf8.Substring(0, 500)   # eyeball the start
```

Check:

- `.text.Length` matches the source file (within a few bytes for newline normalisation).
- Emojis / symbols round-trip cleanly (e.g. `✎` is `✎` and not `âœŽ`).
- The first 500 chars match your file's opening `<!DOCTYPE html>` block.

If `Get-Content -Raw` shows different content than the byte-level decode, you have a Windows PowerShell 5.1 BOM-less UTF-8 issue — see [Phase 3 UTF-8 encoding](phase-3-widget.md#utf-8-encoding-critical).

---

## Verify the right widget HTML is rendered in M365

Even after a successful PATCH, M365 may serve the cached version. To prove what M365 is actually rendering:

1. Open a **new chat conversation** (see [Phase 5 cache rules](phase-5-test.md#test-from-a-fresh-chat-conversation--non-negotiable)).
2. Use the widget — confirm any new visual element / version string is present.
3. If you embedded a version stamp in the widget (e.g. `<!-- WIDGET_VERSION: 2026-06-03-22d -->`), inspect the rendered iframe DOM to confirm the version stamp.

If the rendered version stamp doesn't match the deployed file, the cache hasn't busted yet. Start another new conversation.

---

## Cross-checking widget vs Dataverse vs Activity panel

When a discrepancy exists between three sources, pick the canonical one:

| Source | Trust level |
|---|---|
| Widget optimistic UI | ❌ Lowest — surface-only |
| M365 Copilot Activity panel JSON | ⚠️ Shows what tool returned at the moment of the call — may not reflect later changes |
| Dataverse `read_query` | ✅ Highest — the actual database state |

If the widget shows the new value but Dataverse doesn't, the write failed silently. If Dataverse shows the new value but the widget shows the old, it's a render-state issue (see [Phase 3 §6 State lost on display-mode change](phase-3-widget.md#6-widget-state-lost-on-display-mode-change)).

---

## Phase 7 troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Widget showed success toast but `read_query` shows no new/updated row | `_save_record` silently no-op'd — likely bad agent-supplied GUID, or `value`/`userValue` mis-shaped | Audit the `_save_record` payload — [Phase 3 wire protocol](phase-3-widget.md#_save_record--commit-create-or-update); use two-step `edit_record` → `_save_record` for UPDATE |
| Picklist column stores a label string instead of integer | Widget sent `"High"` instead of `100000001` in `fieldDecisions[].finalValue` | Map picklist labels to integer codes in the widget before building `fieldDecisions[]` |
| Dataverse row exists but lookup `_value` column is null | Widget sent the lookup as a label string instead of the GUID object | Lookups need `{ value: <GUID>, label: <name>, tableName: <target> }` — see [Phase 3 formValues format](phase-3-widget.md#formvalues-format) |
| New `msdyn_aiconfigurations` row created but tool keeps using old behaviour | New row exists but `statecode` ≠ `0` (Publish didn't commit) | Re-open Modify, re-save, verify Save button shows `aria-disabled="true"` after save |
| `read_query` returns the old prompt config | Querying the previously-known config GUID instead of newest row | Query `ORDER BY createdon DESC, $top 1` — see [Verify a prompt Save & Publish committed](#verify-a-prompt-save--publish-committed) |
| PATCH succeeded but emojis garbled in `read_query` result | Windows PowerShell 5.1 BOM-less UTF-8 misdecode | Use `[System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)` in PATCH script — [Phase 3 UTF-8 encoding](phase-3-widget.md#utf-8-encoding-critical) |
| `mcpresourcecontents` query returns `0x80060888` | Wrong body column name | Field is `text`, not `content` |
| Widget shows old version even after verified PATCH | Conversation cache | New chat conversation — [Phase 5 cache rules](phase-5-test.md#test-from-a-fresh-chat-conversation--non-negotiable) |
| Picklist returns integer not in option set (e.g. `100000099`) | Schema added a new option value not enumerated in widget | Add the missing code as a named constant — [Phase 3 §3](phase-3-widget.md#3-option-set-lookup-arrays-must-be-exhaustive) |
| `createdon` on the new config row is older than your Save click | You're looking at a different model's config row | Filter by `_msdyn_aimodelid_value = '<your AI model GUID>'` |

---

## What's next

If verification passes — you're done. The change is live and persisting correctly.

If verification fails, return to the appropriate phase:

- Wrong values stored (CREATE / UPDATE didn't persist what the user picked) → re-check the widget payload in [phase-3-widget.md](phase-3-widget.md#_save_record--commit-create-or-update)
- New prompt config row created but `statecode` ≠ `0` → return to [phase-4-publish.md Step 1](phase-4-publish.md#step-1--save--publish-the-power-app)
- PATCH bytes don't match disk → fix the PowerShell encoding/PATCH per [phase-3-widget.md UTF-8 encoding](phase-3-widget.md#utf-8-encoding-critical)
- Widget renders stale HTML even after verified Dataverse PATCH → start a fresh chat conversation per [phase-5-test.md](phase-5-test.md#test-from-a-fresh-chat-conversation--non-negotiable)
