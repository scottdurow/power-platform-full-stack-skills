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

## Custom events (general mechanism)

The grid customizer (see [`grid-customizer.md`](grid-customizer.md)) uses `context.factory.fireEvent(...)` — a specialized OneGrid hook. For a **regular control that needs to raise its own named events** (e.g. "bundle built", "row activated") beyond the implicit `OnChange` of a bound column, declare them in the manifest and let the host subscribe:

```xml
<event name="onProductSelected" display-name-key="onProductSelected" description-key="onProductSelected" />
```

- **Model-driven apps** subscribe via client API: `formContext.getControl(name).addEventHandler("onProductSelected", handler)`.
- **Canvas apps** surface the event to the maker as a Power Fx `OnProductSelected` handler.

Prefer this over reaching outside the control boundary. (Custom events are a preview feature; the implicit bound-column `OnChange` remains the most portable way to signal a value change.)
