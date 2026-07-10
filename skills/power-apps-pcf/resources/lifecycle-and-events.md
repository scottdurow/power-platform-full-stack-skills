# Control lifecycle, best practices & events

> Reference for the [`power-apps-pcf`](../SKILL.md) skill.
>
> **Read this when:** implementing the control class, avoiding performance/leak pitfalls, targeting more than one host (model-driven vs canvas vs Power Pages), or raising custom events out of the control.

## Control lifecycle

A standard control implements `ComponentFramework.StandardControl<IInputs, IOutputs>`; a React (virtual) control implements `ComponentFramework.ReactControl<IInputs, IOutputs>`.

```ts
export class MyControl implements ComponentFramework.ReactControl<IInputs, IOutputs> {
  init(context, notifyOutputChanged, state, container) { /* one-time setup */ }
  updateView(context): React.ReactElement { /* return elements each render */ return React.createElement(MyComponent, { /* props from context.parameters */ }); }
  getOutputs(): IOutputs { /* values written back to bound properties */ return {}; }
  destroy() { /* cleanup */ }
}
```

- **Standard controls** manipulate the `container` DOM directly and return nothing from `updateView`.
- **Virtual/React controls** return a `React.ReactElement` from `updateView` — the platform renders it. Do **not** call `ReactDOM.render` yourself.
- `notifyOutputChanged()` tells the host to re-read `getOutputs()` after user input.

## Best practices (lifecycle & performance)

- **Request network resources in `init`, not `updateView`.** `updateView` can fire before your `init` fetch returns — and can be called with **null property values** when data isn't ready — so guard for nulls and show a loading state; expect a later `updateView` with real values.
- **Clean up in `destroy`.** Close WebSockets, remove any event handlers you attached outside the container, and (for non-virtual React) call `ReactDOM.unmountComponentAtNode`. Skipping this leaks handlers as the host mounts/unmounts the control repeatedly.
- **Throttle `notifyOutputChanged`.** Don't call it on every keystroke/mousemove — fire on blur or when a gesture completes, or the host is flooded with change events.
- **Never touch anything outside the control's container.** Reaching into the host DOM or calling undocumented `context` internals is unsupported and breaks without notice. In model-driven apps specifically, do **not** use `formContext` — to communicate outward, bind the control to a column and update its value so a column `OnChange` handler (or a custom event) can react.
- **Avoid unnecessary dataset `refresh()`** — each call reloads data from the host and costs a round-trip.
- **Check API availability per host** before using an API — e.g. `context.webAPI` does **not** exist in canvas apps (see below).

## Host targets & limitations (model-driven, canvas, Power Pages)

The same control can run in model-driven apps, canvas apps, custom pages, and Power Pages — but the surfaces differ, and a few limitations bite:

- **Canvas apps have no Dataverse/`webAPI`.** Dataverse-dependent APIs (including `context.webAPI`) are unavailable in canvas; feed data through bound/input properties instead, and let the maker restyle the control via input properties mapped to Fluent theme tokens.
- **Bundle everything, or use platform libraries.** A control must either use the React/Fluent **platform libraries** or bundle all dependencies into its one code bundle. Loading external scripts via a `<script>` tag is not supported (and breaks offline). Each non-platform control ships its own copy of shared libs, so keep the number of controls on a canvas screen small.
- **ES5 by default.** The template targets ES5 for older browsers; if you don't need them, set `target` to ES6 in `tsconfig.json` to drop polyfills.

## Fluent UI v9 flyouts (Popover / Menu / Tooltip / Dropdown) get clipped — set `mountNode`

When your control renders its **own** grid/matrix or any scrollable / `overflow`-clipped layout (a
self-rendered dataset control, a timesheet matrix, a card list), a Fluent v9 flyout opened inside it
can render **behind** sibling rows or get **clipped** by the container — the v9 portal mounts inside
the nearest stacking/overflow context rather than escaping it. Symptom: the popover/menu is cut off,
hidden, or a table row paints over it.

**Fix — give the flyout a `mountNode` outside the clipping context:**

```tsx
<Popover mountNode={document.body}>{/* … */}</Popover>
// Same for Menu, Tooltip, Combobox/Dropdown, and DatePicker/TimePicker (compat packages).
```

- `document.body` is the simplest escape and works in the model-driven host; a stable high-`z-index`
  container you own is more robust if the host re-parents body children.
- Also applies inside a grid **cell renderer** — see [`grid-customizer.md`](grid-customizer.md).
- This is the modern replacement for the old Fabric-v8 `DetailsList` + `Sticky` z-index hack
  (z-indexing `#__flyoutRootNode` / `div[id^="ViewSelector"]`): use `mountNode` for v9 portals, and
  keep the z-index hack only for a legacy v8 `DetailsList` sticky header.
- Test with the flyout opened on the **last visible row** and while **horizontally scrolled** — that's
  where clipping appears first.

## Custom events (general mechanism)

The grid customizer (see [`grid-customizer.md`](grid-customizer.md)) uses `context.factory.fireEvent(...)` — a specialized OneGrid hook. For a **regular control that needs to raise its own named events** (e.g. "bundle built", "row activated") beyond the implicit `OnChange` of a bound column, declare them in the manifest and let the host subscribe:

```xml
<event name="onProductSelected" display-name-key="onProductSelected" description-key="onProductSelected" />
```

- **Model-driven apps** subscribe via client API: `formContext.getControl(name).addEventHandler("onProductSelected", handler)`.
- **Canvas apps** surface the event to the maker as a Power Fx `OnProductSelected` handler.

Prefer this over reaching outside the control boundary. (Custom events are a preview feature; the implicit bound-column `OnChange` remains the most portable way to signal a value change.)

## Calling a Custom API / action / function (`context.webAPI.execute`)

`context.webAPI` officially exposes **CRUD only** (`createRecord` / `updateRecord` / `deleteRecord` /
`retrieveRecord` / `retrieveMultipleRecords`). To invoke a **Custom API**, action, or bound/unbound
function you use `context.webAPI.execute` — which is **undocumented and officially unsupported**: it's
omitted from the `ComponentFramework.WebApi` type definitions, so you must cast past the type checker.

**Manifest prerequisite** — declare the Web API feature in `ControlManifest.Input.xml`:

```xml
<feature-usage>
  <uses-feature name="WebAPI" required="true" />
</feature-usage>
```

**Call it** — cast to `any` (the method isn't in the typings) and describe the operation via
`getMetadata()`:

```ts
const webApiAny = this.context.webAPI as any;   // 'execute' is not in the type definitions

const request = {
  getMetadata: () => ({
    boundParameter: null,            // 'entity' if the API is bound to a table
    parameterTypes: {
      InputParameterName: { typeName: "Edm.String", structuralProperty: 1 },
    },
    operationType: 0,                // 0 = Action, 1 = Function
    operationName: "your_CustomApiOrActionName",
  }),
  InputParameterName: "YourValue",
};

const response = await webApiAny.execute(request);
if (response.ok) {
  const data = await response.json();
  // …
}
```

**Caveats:**

- **Unsupported.** Microsoft may change these internals without notice — it can break on a platform update.
- **Model-driven apps / custom pages only.** `context.webAPI` (even its CRUD methods) is
  restricted/unavailable in standalone **canvas apps**, so this won't work there.
- **Strictly-supported alternative:** keep `execute` out of the PCF and instead `dispatchEvent` a
  custom event to a **host form script** that calls the supported `Xrm.WebApi.online.execute`. This
  matches the "communicate outward via a bound column's `OnChange` or a custom event" rule — the
  control stays host-agnostic and the Custom API call lives on a supported surface.
