# End-to-end checklist

Run through this before declaring a custom-tool change "done". Each item links to the resource that owns the rule.

## Prompt (Phase 1)

- [ ] Prompt has a REQUIRED input declaration in paragraph [2] — [`phase-1-prompt.md`](phase-1-prompt.md)
- [ ] Prompt has no redundant filter instructions duplicating the grounding pill — [`phase-2-grounding.md`](phase-2-grounding.md)
- [ ] Prompt has an explicit strict JSON shape that matches the widget's reads — [`phase-1-prompt.md`](phase-1-prompt.md)
- [ ] Prompt has an empty-result fallback paragraph — [`phase-1-prompt.md`](phase-1-prompt.md)

## Grounding (Phase 2)

- [ ] Knowledge-source pill binds the filter attribute to the input parameter — [`phase-2-grounding.md`](phase-2-grounding.md)
- [ ] Every column the prompt reads is added as a pill — [`phase-2-grounding.md`](phase-2-grounding.md)

## Widget (Phase 3)

- [ ] Widget handles missing/empty `sc` fields without throwing — [`phase-3-widget.md`](phase-3-widget.md)
- [ ] HITL UPDATE payload has `value: null` + `userValue: <code>` + matching `fieldDecisions[]` — [`phase-3-widget.md`](phase-3-widget.md)
- [ ] HITL CREATE flows use `app.sendMessage` (NOT `app.callServerTool('create_record', …)`) and rely on the chat form's **Accept and save** button — [`critical-rules.md`](critical-rules.md) (rule 5)
- [ ] Widget deployed via [`scripts/deploy-widget.ps1`](../scripts/deploy-widget.ps1) — round-trip verified

## Publish (Phase 4)

- [ ] App **Save and Publish** clicked; Save button confirms `aria-disabled="true"` — [`phase-1-prompt.md`](phase-1-prompt.md)
- [ ] Declarative agent instructions explicitly name the tool and how to derive input — [`phase-4-publish.md`](phase-4-publish.md)
- [ ] Agent ZIP re-uploaded via Teams Admin Center if the manifest changed; agent removed + re-added in M365 — [`phase-4-publish.md`](phase-4-publish.md)

## Test + verify (Phases 5–7)

- [ ] **Fresh chat conversation started** after every widget redeploy to defeat iframe caching — [`phase-5-test.md`](phase-5-test.md)
- [ ] Happy-path tested in M365 with input baked into the prompt — [`phase-5-test.md`](phase-5-test.md)
- [ ] Empty-input fallback tested — [`phase-5-test.md`](phase-5-test.md)
- [ ] Bogus-input grounding-empty case tested — [`phase-5-test.md`](phase-5-test.md)
- [ ] Dataverse `mcp_microsoft_dat_read_query` confirms every expected write landed (UPDATEs **and** CREATEs) — [`phase-7-verify.md`](phase-7-verify.md)
- [ ] Developer-mode Activity inspected for tool I/O on any unexpected behaviour — [`phase-6-debug.md`](phase-6-debug.md)
