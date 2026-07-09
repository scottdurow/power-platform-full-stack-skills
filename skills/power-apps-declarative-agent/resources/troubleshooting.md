# Top failure modes — quick triage

When something looks wrong, scan this table first. Each row links to the resource that owns the full fix.

| Symptom | Likely cause | Fix |
|---|---|---|
| Widget renders with stub/empty fields | Prompt allowed empty input; no fallback | Add a REQUIRED-input + empty-result fallback paragraph → [`phase-1-prompt.md`](phase-1-prompt.md) |
| Widget never renders, agent answers with prose | Declarative-agent instructions don't direct it to the tool | Tell it WHEN + HOW to derive input → [`phase-4-publish.md`](phase-4-publish.md) |
| `_save_record` 400 / silently no-op | `value` not null, `userValue` missing, or `message` passed as string | Re-check payload → [`phase-3-widget.md`](phase-3-widget.md) (`_save_record` section) |
| Widget's CREATE / `view_data` / Refresh button silently no-ops | Called `app.callServerTool` for a chat-side HITL surface | Switch to `app.sendMessage` round-trip → [`phase-3-widget.md`](phase-3-widget.md) (`app.sendMessage` section) |
| Just deployed; activity log shows old behaviour | MCP App iframe cached; `location.reload()` doesn't clear it | Start a **new chat conversation** → [`phase-5-test.md`](phase-5-test.md) |
| Save & Publish "succeeded" but old prompt still runs | Save button still enabled — publish didn't commit | Reopen Modify, re-save, verify `aria-disabled="true"` → [`phase-1-prompt.md`](phase-1-prompt.md) |
| Network trace shows no MCP calls | Calls are server-side (M365 substrate → Power Platform) | Use Developer-mode Activity panel → [`phase-6-debug.md`](phase-6-debug.md); verify via Dataverse MCP → [`phase-7-verify.md`](phase-7-verify.md) |
| Widget HTML PATCHed but `?cb=…` and page reload still show old version | M365 caches widget by tool-content hash for the conversation lifetime | New chat conversation is the ONLY reliable cache-bust → [`phase-5-test.md`](phase-5-test.md) |
| `0x80060888 ResourceDoesNotExists` on `mcpresourcecontents` PATCH | Used `content` instead of `text` as the body column | Switch to `text` (see Critical rule 14 in [`critical-rules.md`](critical-rules.md)) |
| UTF-8 characters mangled after deploy (`✎` → `âœŽ`) | `Get-Content -Raw` decoded BOM-less file as Windows-1252 | Use [`scripts/deploy-widget.ps1`](../scripts/deploy-widget.ps1); never hand-roll `Get-Content -Raw` |
| Row badges render with wrong label even though KPI counts are right | Option-set code missing from widget's lookup array | Enumerate ALL codes as constants → [`phase-3-widget.md`](phase-3-widget.md) (option-set arrays section) |
| Agent-supplied GUID returns `Entity Does Not Exist` on `_save_record` | LLM hallucinated a well-formed GUID | Use two-step `edit_record` → `_save_record` pattern (Critical rule 6 in [`critical-rules.md`](critical-rules.md)) |
