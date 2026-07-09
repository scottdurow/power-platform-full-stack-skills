# Project setup & the control manifest

> Reference for the [`power-apps-pcf`](../SKILL.md) skill.
>
> **Read this when:** scaffolding a new PCF project or deciding what goes in `ControlManifest.Input.xml` (control type, properties, dataset, platform libraries).

## Scaffold the project

```bash
# --template: "field" (single-value control) or "dataset" (grid/subgrid/list control)
# --framework react: build a VIRTUAL/React control that SHARES the platform's React + Fluent
#   (smaller bundle, faster load, host theme alignment). Omit it only for a plain-DOM control.
pac pcf init --namespace Contoso --name MyControl --template dataset --framework react
npm install
```

Structure:

```text
MyControl/
  ControlManifest.Input.xml   # component contract: properties, resources, feature usage
  index.ts                    # the control class (lifecycle)
  generated/                  # ManifestTypes.d.ts (IInputs/IOutputs) — regenerated on build
```

## The manifest (`ControlManifest.Input.xml`)

The manifest is the contract between your control and the host. Key attributes:

- `<control namespace="…" constructor="…" version="…" control-type="standard|virtual">` — use **`virtual`** for React controls (the platform owns the React root; you return elements, not DOM). Bump `version` on every change so the platform picks up the update.
- `<property name="…" of-type="SingleLine.Text|Whole.None|…" usage="bound|input" required="true|false" />` — `bound` maps to a table column; `input` is a configuration value passed in but not written back.
- `<data-set name="…">` — for dataset templates; exposes `context.parameters.<name>` with `.records`, `.columns`, `.sortedRecordIds`, and paging.
- `<resources>` — `<code path="index.ts" />` plus, for a virtual control, `<platform-library name="React" version="16.14.0" />` and `<platform-library name="Fluent" version="9.46.2" />`.

## Platform libraries (virtual/React controls)

**Platform libraries** let every control share the host's single React/Fluent instance instead of each control bundling its own copy — smaller bundles, faster load, and automatic alignment with the host Fluent design system. If your control doesn't use Fluent, remove the Fluent `platform-library` line.

> **Fluent platform-library version pin.** `platform-library name="Fluent" version="9.68.0"` is **not supported** by the runtime and fails to load. Use **`9.46.2`**. Pin React to a supported platform version (e.g. `16.14.0`) rather than bundling your own, and rebuild + redeploy virtual controls with a current CLI (`pac install latest`) so they track platform React upgrades.
