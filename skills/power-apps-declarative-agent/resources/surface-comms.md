# Surface-agnostic comms — when to use each mechanism

> **Reference for:** The [`power-apps-declarative-agent`](../SKILL.md) skill (widget/agent side) and
> the [`power-apps-pcf`](../../power-apps-pcf/SKILL.md) skill (the in-app control side).
>
> **What this covers:** The decision matrix for wiring the agent, an MCP **widget**, and an in-app
> **PCF/model-driven app** together — which mechanism to use for each job, and, just as important,
> what NOT to route through each one.

## The one principle everything follows

**A widget may be the only thing the user can see.** The same tool result renders in the desktop
**sidecar**, on **mobile**, in **Outlook**, in **Teams**, and in **BizChat**. In most of those there
is **no** co-located model-driven app, **no** PCF, and **no** top-frame listener.

So design every widget to be **fully self-sufficient**:

- Fetch its own data with `load_data` / `callServerTool` (not by asking a co-located control).
- Commit its own writes with `create_record`, and **show success on its own**.
- Treat `postMessage`-to-PCF and `Xrm.Copilot.sendPrompt` as **progressive enhancements** that must
  degrade gracefully — never as a dependency for the action to succeed.
- Prefer **full-screen display mode** so the widget isn't awkwardly scrolled inside a chat card.

If removing the sidecar (or running on mobile) breaks an essential feature, the design is wrong.

## Decision matrix

| Feature | Use it for | Don't use it for |
| --- | --- | --- |
| **MCP Custom Tool (prompt)** | AI reasoning: intent parsing, classification, fuzzy matching, summarization. Returning a small structured envelope that tells the widget what to fetch. | Data retrieval. If the LLM is just serializing Dataverse rows into JSON, it adds latency, cost, and hallucination. Use `load_data` instead. |
| **MCP Widget (Custom HTML)** | Interactive UI the user acts on before committing: confirm chips, grids, triage boards. Must be self-contained and work identically on mobile, in Outlook, in Teams, and in the desktop sidecar. Use full-screen mode to avoid awkward scrolling. | Passive text that doesn't need buttons. And never assume another surface (the MDA app, a PCF) is visible alongside the widget — the widget may be the only thing visible. |
| **`callServerTool` (from widget)** | Deterministic data ops: `load_data` with FetchXml for filtered reads, `create_record` for confirmed writes. This is the widget's primary data path and works everywhere without depending on any co-located surface. | Multi-step deterministic workflow orchestration. For sequenced logic use agent instructions, Custom APIs, or a flow. |
| **`sendMessage` (from widget)** | One-shot agent requests triggered by a user action (e.g. a Reconcile button that asks the agent to read the calendar). The response renders in the same chat surface. | Back-and-forth loops between widget and agent. Each round-trip is 15–30s, non-deterministic, and creates a confusing chat history. |
| **`postMessage` to top (widget → PCF)** | Fire-and-forget notification **after** the widget has already committed to Dataverse — a convenience hint that lets a co-located PCF refresh in place. The widget never knows or cares whether anyone received it. | Any behaviour required for the action to succeed. The widget must commit to Dataverse first and show success independently. On mobile, in Outlook, and in BizChat there is **no** top-frame listener. |
| **`Xrm.Copilot.sendPrompt` (PCF → agent)** | A shortcut button inside an app that saves the user from typing a prompt, with context supplied by the current view. Hidden or replaced with a direct Dataverse action when no sidecar is detected. The app must still be fully functional without it. | Required app logic routed through the agent. It's slow, unreliable, hard to regression-test, and doesn't exist on mobile. If removing the sidecar breaks an essential feature, avoid it. |
| **Dataverse KS pill (in prompt)** | Small, bounded lookup data the LLM reasons over: a project list for fuzzy name matching, a category set for classification. | Large transactional tables, date-range filtering, or data the widget just needs to display verbatim. The LLM adds hallucination risk and latency for zero reasoning value. |
| **`load_data` / `view_data` (built-in tool)** | Any query where you know the filter conditions: date ranges, status filters, paging, joins. Deterministic, fast, and works everywhere the widget renders. | Open-ended retrieval where AI reasoning is needed to determine the filters. Use the prompt to decide *what* to query, then pass those parameters to `load_data`. |

## The pattern the matrix encodes

Reasoning and retrieval are **separate jobs**, wired in this order:

```text
prompt (reason: parse intent / classify, over a small KS pill)
   │  returns a small envelope: "fetch these filters" / "propose these rows"
   ▼
widget (render the proposal; user reviews/edits)
   │
   ├─ load_data / callServerTool ── deterministic read with known filters  (primary data path)
   ├─ create_record ─────────────── confirmed write                        (primary commit path)
   ├─ sendMessage ───────────────── one-shot "agent, go do X" on a button   (optional)
   └─ postMessage → PCF ─────────── fire-and-forget "I committed, refresh"   (convenience only)
```

- Let the **prompt** decide *what* to query; let **`load_data`** actually query it.
- Keep transactional/verbatim data **out** of the prompt and KS pill.
- Every arrow that leaves the widget for another surface (`postMessage`, and the PCF's
  `Xrm.Copilot.sendPrompt`) is optional polish — the core flow must complete on the widget alone.

## The in-app (PCF) side

The two mechanisms that touch a model-driven app / PCF — `Xrm.Copilot.sendPrompt` (PCF → agent) and
receiving the widget's `postMessage` — are **desktop-sidecar-only** and are documented, with the
feature-detection and graceful-degradation rules and the live-agent-id resolution, in
[`../../power-apps-pcf/resources/copilot-integration.md`](../../power-apps-pcf/resources/copilot-integration.md).

## Anti-patterns (quick list)

- ❌ Using a prompt to serialize Dataverse rows the widget will display verbatim → use `load_data`.
- ❌ A widget that only works because a PCF/MDA is open next to it → it must stand alone.
- ❌ Making a write "succeed" only after a `postMessage` is received → commit first, hint second.
- ❌ Widget ↔ agent ping-pong loops → one-shot `sendMessage`, or move sequencing into agent
  instructions / a Custom API.
- ❌ Baking an essential feature behind `Xrm.Copilot.sendPrompt` → it's a shortcut, not a dependency
  (and it's absent on mobile).
