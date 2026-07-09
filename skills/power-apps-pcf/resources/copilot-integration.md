# PCF ↔ Copilot / agent integration (desktop sidecar only)

> **Reference for:** The [`power-apps-pcf`](../SKILL.md) skill. For the widget/agent side and the full
> when-to-use decision matrix, see
> [`../../power-apps-declarative-agent/resources/surface-comms.md`](../../power-apps-declarative-agent/resources/surface-comms.md).
>
> **What this covers:** Wiring an in-app PCF control to the Microsoft 365 Copilot **sidecar** — a
> button that sends a context-rich prompt to the app's agent, and receiving a "refresh in place" hint
> from an in-Copilot widget after it has committed. This is the "brownfield AI" glue that lights up an
> **existing** app with agentic actions.

## The golden rule — enhancement, never dependency

These APIs only exist in the **desktop model-driven-app sidecar**. They are **absent on mobile, in
Outlook, and in BizChat**. Therefore:

- **Feature-detect** every Copilot API and **hide or replace** the affected UI when it's missing.
- The app **must be fully functional without the sidecar** — anything the agent shortcut does must
  also be reachable through a direct Dataverse action in the app.
- These APIs are **preview/evolving** — confirm current names and shapes against Microsoft Learn
  (`microsoft_docs_search` for "Xrm.Copilot") before shipping.

## PCF → agent: send a prompt to the sidecar

Give the user a button that hands the agent a fully-formed, context-rich prompt (so they don't type
it). Build the prompt from the current view/record, then:

```ts
const copilot = (window as unknown as { Xrm?: { Copilot?: {
  sendPromptToM365Copilot?: (p: string, o?: { autoSubmit?: boolean; gptId?: string }) => Promise<void>;
} } }).Xrm?.Copilot;

if (!copilot?.sendPromptToM365Copilot) {
  // No sidecar → hide the button, or run the equivalent as a direct Dataverse action.
  return;
}
const gptId = await this.resolveDefaultAgentGptId();       // see next section
await copilot.sendPromptToM365Copilot(prompt, { autoSubmit: true, ...(gptId ? { gptId } : {}) });
```

`autoSubmit: true` runs the prompt immediately; omit it to drop the text into the chat box for the
user to send.

## Resolving the live agent id (`gptId`) at runtime

Never bake the agent GUID into the control. The platform **mints and auto-updates** an environment
variable each time the agent is (re)published — read its value at runtime so the button always targets
the current agent:

```ts
private async resolveDefaultAgentGptId(): Promise<string | null> {
  const schema = "<prefix>_M365CopilotDefaultAgent_<AppName>";   // platform-minted per app
  const q =
    "?$select=defaultvalue&$filter=schemaname eq '" + schema + "'" +
    "&$expand=environmentvariabledefinition_environmentvariablevalue($select=value)&$top=1";
  const res = await this.context.webAPI.retrieveMultipleRecords("environmentvariabledefinition", q);
  const def = res.entities[0];
  const val = def?.environmentvariabledefinition_environmentvariablevalue?.[0]?.value;
  return val ?? def?.defaultvalue ?? null;
}
```

## Widget → PCF: receive a "refresh in place" hint

An in-Copilot widget, **after it has already committed to Dataverse**, may post a fire-and-forget hint
so a co-located PCF refreshes without a full reload. Register a handler:

```ts
const ACTION = "esv.logTime.save";                      // your app-specific action name
const copilot = (window as any).Xrm?.Copilot;
copilot?.addActionHandler?.(ACTION, (data: { entries: unknown[] }) => {
  this.applyRefresh(data);                              // re-query / re-render in place
});

// Fallback for hosts that don't expose addActionHandler — listen for the raw postMessage:
window.addEventListener("message", (e) => {
  if (e.data?.eventName === "powerapps.copilot.chat.action" && e.data.action === ACTION) {
    this.applyRefresh(e.data.actionData);
  }
});
```

The widget sends it with
`window.top.postMessage({ eventName: "powerapps.copilot.chat.action", action, actionData }, "*")`.

**This is a convenience only.** The write already succeeded in the widget; the hint just saves a
manual refresh. If no PCF is listening (mobile, Outlook, BizChat, or the app simply isn't open), the
message is harmlessly dropped — the data is already correct in Dataverse.

## Optional: the staged-edit convenience loop

A tidy pattern when both surfaces happen to be visible: the widget stages a proposal, the user
confirms, the widget commits via `create_record`, **then** posts the hint so the in-app matrix/grid
repaints the newly-created rows in place. The staging + commit live entirely in the widget; the
in-app repaint is the only thing the `postMessage` drives.

## Testing checklist

- Run the control with the **sidecar closed**: the Copilot button must be hidden/replaced and every
  feature must still be reachable.
- Open the control on **mobile** (or simulate no `Xrm.Copilot`): no errors, no dead buttons.
- Verify the write path works **without** any `postMessage` listener present — the widget's own
  success state is the source of truth, the in-app refresh is a bonus.
