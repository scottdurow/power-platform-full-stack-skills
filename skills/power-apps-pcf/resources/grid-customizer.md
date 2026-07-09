# Grid Customizer (OneGrid Cell Renderers)

> Reference for the [`power-apps-pcf`](../SKILL.md) skill.
>
> **Scenario:** you want to change how **cells in an existing model-driven grid** look — status badges, colored severity pills, icons, inline progress bars, conditional formatting — **without** replacing the grid, its sorting/paging, or its command bar. You do this by registering a **grid customizer** against `Microsoft.PowerApps.PowerAppsOneGrid`, which lets you override the renderer for specific column data types while the platform keeps owning the grid.

This is NOT a normal bound control. It renders nothing itself (`updateView` returns an empty fragment); its whole job is to hand the grid a set of **cell renderer overrides** through an event.

---

## 1. Manifest requirements

```xml
<control namespace="Contoso" constructor="GridCustomizer" version="1.0.0"
         display-name-key="GridCustomizer" control-type="virtual">
  <!-- EventName MUST be usage="input" (NOT "bound"). A bound property fails
       customcontroldefaultconfig registration with "property binds to field not allowed". -->
  <property name="EventName" display-name-key="EventName"
            of-type="SingleLine.Text" usage="input" required="true" />
  <resources>
    <code path="index.ts" order="1" />
    <platform-library name="React" version="16.14.0" />
    <platform-library name="Fluent" version="9.46.2" />   <!-- 9.68.0 is NOT supported -->
  </resources>
</control>
```

- **`control-type="virtual"`** — required; the customizer is a React control.
- **`EventName` property, `of-type="SingleLine.Text"`, `usage="input"`** — the grid passes the event name in via config; the control fires that event back with the overrides.
- **Fluent `9.46.2`** — `9.68.0` fails to load at runtime.

---

## 2. The control — fire the customizer, don't set it

The single most common mistake: calling `context.parameters.PAOneGridCustomizer.setCellRendererOverrides(...)`. That method does **not** wire anything. You must **fire an event** through the factory with the customizer object as the payload.

```ts
import * as React from "react";

export class GridCustomizer implements ComponentFramework.ReactControl<IInputs, IOutputs> {
  init(context: ComponentFramework.Context<IInputs>): void {
    const eventName = context.parameters.EventName.raw as string;

    const paOneGridCustomizer = {
      cellRendererOverrides: {
        // Keys MUST match the ColumnDataType enum string (see §3).
        "OptionSet": (props: CellRendererProps, rendererParams: GetRendererParams) => {
          const columnName = rendererParams.colDefs[rendererParams.columnIndex].name;
          if (columnName !== "zava_severity") return undefined; // fall back to default for other columns
          return React.createElement(SeverityBadge, { value: props.value });
        },
      },
    };

    // ✅ CORRECT: fire the event with the customizer payload
    context.factory.fireEvent(eventName, paOneGridCustomizer);
    // ❌ WRONG: context.parameters.PAOneGridCustomizer.setCellRendererOverrides(...)  — no effect
  }

  updateView(): React.ReactElement {
    // The customizer renders nothing of its own.
    return React.createElement(React.Fragment);
  }

  getOutputs(): IOutputs { return {}; }
  destroy(): void {}
}
```

**Renderer function signature** (return `undefined`/`null` to defer to the platform's default cell):

```ts
(props: CellRendererProps, rendererParams: GetRendererParams) => React.ReactElement | null | undefined
```

- Get the current column's logical name from `rendererParams.colDefs[rendererParams.columnIndex].name` and early-return `undefined` for columns you don't want to customize — otherwise you restyle every column of that data type.

---

## 3. `cellRendererOverrides` keys = `ColumnDataType` enum strings

Register overrides keyed by the column's data type. The keys are exact enum strings:

`"OptionSet"`, `"Decimal"`, `"Currency"`, `"DateOnly"`, `"DateAndTime"`, `"Lookup"`, `"Text"`, `"Integer"`, `"WholeNumber"`, `"Whole.None"`.

> **Integer columns need all three of `"Whole.None"`, `"Integer"`, `"WholeNumber"`** registered to guarantee coverage — different columns surface under different keys depending on format. If a whole-number column isn't picking up your renderer, you've likely only registered one of the three.

---

## 4. Wire the customizer to a grid via `customcontroldefaultconfig`

Assign the customizer to a table's grid through a `customcontroldefaultconfig` record whose `controldescriptionxml` points at `Microsoft.PowerApps.PowerAppsOneGrid` and passes your customizer's full name in the **`GridCustomizerControlFullName`** parameter.

- **The parameter name is `GridCustomizerControlFullName`** — *not* `CustomizerControl`. Its value is the fully-qualified control name (`<namespace>.<constructor>`, e.g. `Contoso.GridCustomizer`).
- The `PowerAppsOneGrid` control stays the grid; the customizer only overrides cell rendering.

---

## 5. Deployment gotchas (the expensive ones)

- **Do NOT rely on `pac pcf push` to attach a grid customizer.** `pac pcf push` **replaces the entity's default grid control** with your PCF, which renders the PCF *instead of* the standard grid and can leave the grid blank/broken. Push the control to the environment, then attach it via `customcontroldefaultconfig` (§4) — do not let `pac pcf push` rebind the default grid.
- **`pac pcf push` runs PublishAll, which WIPES `customcontroldefaultconfig` records.** Re-apply your grid config after **every** push. Script it so it's a one-command reconfigure.
- **If a push has broken a grid**, restore it with a `customcontroldefaultconfig` pointing back to the standard grid `MscrmControls.Grid.ReadOnlyGrid` (or to your customizer via `GridCustomizerControlFullName`).
- **Deleting `customcontrol` rows does NOT clear published entity metadata.** The grid binding persists in the server-side cache after you delete the control. To actually change the binding, re-push the control or create `customcontroldefaultconfig` overrides — deleting alone leaves the old binding live.
- **Cache:** `pac pcf push` is a full rebuild (~1–2 min) and the player caches JS hard — use `&forceReload=true` or a hard refresh to see changes.

---

## 6. Fluent UI v9 flyouts in cells render behind the grid — set `mountNode`

A Fluent v9 flyout opened from a cell renderer — `Popover`, `Menu`, `Tooltip`, `Combobox` / `Dropdown`
listbox, `DatePicker` / `TimePicker` — can render **behind the grid rows** or get **clipped** by the
grid's scroll container. The cell lives deep inside the platform's virtualized, `overflow`-clipped grid
DOM, and the v9 portal mounts inside that constrained stacking/overflow context instead of escaping it.
Symptom: the popover is invisible, half-cut, or a row paints on top of it.

**Fix — portal the flyout out of the grid with `mountNode`:**

```tsx
// Give the flyout a mount node OUTSIDE the grid's clipping/stacking context.
<Popover mountNode={document.body}>{/* … */}</Popover>
// Menu, Tooltip, Combobox/Dropdown, DatePicker (react-datepicker-compat),
// and TimePicker (react-timepicker-compat) all accept mountNode the same way.
```

- `document.body` is the simplest escape and works in the model-driven grid host; a stable
  high-`z-index` container you own is more robust if the host later re-parents body children.
- If the portal target itself still competes, also raise the flyout container's `z-index`.
- This is the **v9 replacement** for the old Fabric-v8 trick of z-indexing `#__flyoutRootNode` /
  `div[id^="ViewSelector"]` — don't reach for the v8 hack on v9 portals. For a self-rendered dataset
  grid (not a cell renderer) see [`lifecycle-and-events.md`](lifecycle-and-events.md).
- Verify by opening the flyout on the **last visible row** and while **horizontally scrolled** — those
  are where clipping shows first.

---

## 7. Reference template

Start from the official sample rather than hand-rolling the customizer plumbing:
`PowerApps-Samples/component-framework/resources/GridCustomizerControlTemplate`.
