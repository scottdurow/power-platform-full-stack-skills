---
name: power-apps-pcf
description: Build and deploy Power Apps Component Framework (PCF) code components — field controls, dataset controls, and grid customizers — for model-driven apps and canvas apps. Covers pac pcf init/push, the ControlManifest, the control lifecycle, React (virtual) controls, and the OneGrid cell-renderer / grid-customizer pattern with its Dataverse configuration. USE WHEN the user wants to build a PCF control, code component, custom column formatting, a grid customizer, cell renderers, conditional grid formatting, or mentions ControlManifest.Input.xml, pac pcf, PowerAppsOneGrid, CellRendererOverrides, or customcontroldefaultconfig. DO NOT USE FOR Power Apps Code Apps (standalone React apps — use power-apps-code-apps) or generative pages (use power-apps-genpage).
user-invocable: true
---

# Power Apps Component Framework (PCF) — Code Components

Build reusable UI components that plug into **model-driven and canvas apps** and run inside the host form/grid. A PCF control receives a `context` object from the host, renders into a host-owned container (DOM or React), and reads/writes bound data through the framework — it is NOT a standalone app.

## When to use PCF (and when not to)

| Use PCF when… | Use something else when… |
|---|---|
| You need custom rendering for a **field**, a **dataset/subgrid**, or the **main grid** of an existing table | You're building a standalone app → **power-apps-code-apps** |
| You want to **restyle/reformat grid cells** (badges, icons, bars) without replacing the grid → grid customizer | You want a full page in an MDA → **power-apps-genpage** |
| The component must be reusable across many forms/apps and governed as a solution component | A one-off screen or dashboard → genpage or a code app |

> **PCF ≠ Code App.** PCF controls receive `context` from the host and use `context.webAPI` / `context.parameters`. Code Apps call `getContext()` and generated service classes. Do not mix the two API surfaces.

## Prerequisites

| Check | How | If missing |
|---|---|---|
| PAC CLI | `pac --version` | `dotnet tool install --global Microsoft.PowerApps.CLI.Tool` |
| Node LTS + npm | `node --version` (18+) | Install Node LTS |
| .NET SDK (for solution build) | `dotnet --version` | Install .NET SDK |
| Authenticated env | `pac org who` | `pac auth create --deviceCode` then `pac env select --environment <url>` |

## Critical rules — punch-list

These are the mistakes that cost the most time. Each links to the resource with the full fix.

1. **Grid customizer: fire the event, don't set it.** Use `context.factory.fireEvent(eventName, customizer)` — `setCellRendererOverrides()` does nothing. → [`resources/grid-customizer.md`](resources/grid-customizer.md)
2. **Customize the few grid columns that carry a signal — not the whole grid.** Override status/progress/variance/score/trend columns; leave `Text` and `Lookup` on the platform renderer (a blanket `Lookup` override silently destroys record navigation). Always narrow by column logical name and return `undefined` to defer. → [`resources/grid-customizer.md`](resources/grid-customizer.md)
2. **Fluent platform-library `9.68.0` is unsupported** — use `9.46.2`, and pin React to a supported version. → [`resources/setup-and-manifest.md`](resources/setup-and-manifest.md)
3. **Deploy a PRODUCTION build.** `pac pcf push` / `npm run build` default to a dev build that's oversized and can be import-blocked — set `<PcfBuildMode>production</PcfBuildMode>`. → [`resources/build-deploy-alm.md`](resources/build-deploy-alm.md)
4. **`pac pcf push` can break a table's default grid, and PublishAll wipes `customcontroldefaultconfig`.** Attach grid customizers via config and re-apply after every push. → [`resources/grid-customizer.md`](resources/grid-customizer.md)
5. **Never touch the host DOM or `formContext`.** Communicate outward through a bound column's `OnChange` or a custom event. → [`resources/lifecycle-and-events.md`](resources/lifecycle-and-events.md)
6. **Guard `updateView` for null props and clean up in `destroy`.** → [`resources/lifecycle-and-events.md`](resources/lifecycle-and-events.md)
7. **Canvas apps have no `context.webAPI`.** Feed data via bound/input properties. → [`resources/lifecycle-and-events.md`](resources/lifecycle-and-events.md)
8. **Copilot/agent integration is a convenience, not a dependency.** `Xrm.Copilot.sendPromptToM365Copilot` and receiving a widget's `postMessage` only work in the desktop sidecar — feature-detect and hide them; the app MUST be fully functional without the agent (none of it exists on mobile). → [`resources/copilot-integration.md`](resources/copilot-integration.md)

## Where to look

Start with the resource that matches what you're doing — each is loaded on demand, so read the one you need rather than all of them.

| The task | Read |
|---|---|
| Scaffold a project, choose the control type, author the manifest / platform libraries | [`resources/setup-and-manifest.md`](resources/setup-and-manifest.md) |
| Implement the control (lifecycle), avoid perf/leak pitfalls, target canvas vs model-driven, raise custom events, call a Custom API/action (`context.webAPI.execute`) | [`resources/lifecycle-and-events.md`](resources/lifecycle-and-events.md) |
| Build, push, ship a production build, package into a versioned solution (ALM) | [`resources/build-deploy-alm.md`](resources/build-deploy-alm.md) |
| Restyle grid cells without replacing the grid (badges, icons, bars) — OneGrid customizer, and **which columns are worth it** | [`resources/grid-customizer.md`](resources/grid-customizer.md) |
| Wire an in-app button to the Copilot sidecar, or receive a commit hint from a widget (convenience-only, desktop-only) | [`resources/copilot-integration.md`](resources/copilot-integration.md) |
| Something's broken — quick triage by symptom | [`resources/troubleshooting.md`](resources/troubleshooting.md) |

## Persisting lessons

When you hit a new PCF platform quirk, add it to the resource file that owns the topic (e.g. [`resources/troubleshooting.md`](resources/troubleshooting.md) or [`resources/grid-customizer.md`](resources/grid-customizer.md)) rather than only to a project's `.copilot/state` — see the **workflow-state** skill, rule 10.
