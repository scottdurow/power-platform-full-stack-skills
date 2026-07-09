# Top failure modes — quick triage

> Reference for the [`power-apps-pcf`](../SKILL.md) skill.
>
> **Read this when:** something is broken — the control won't load, a grid renders blank, config keeps vanishing, or a customizer never fires. Scan for your symptom first; each row links to the resource that owns the full fix.

| Symptom | Likely cause | Fix |
|---|---|---|
| Grid customizer never fires | Called `setCellRendererOverrides()` instead of firing the event | Use `context.factory.fireEvent(eventName, customizer)` → [`grid-customizer.md`](grid-customizer.md) |
| `platform-library` Fluent fails to load / control won't render | Pinned Fluent `9.68.0` | Use `9.46.2`; pin React to a supported version → [`setup-and-manifest.md`](setup-and-manifest.md) |
| Grid renders blank / broken after `pac pcf push` | `pac pcf push` replaced the entity's default grid control | Reconfigure via `customcontroldefaultconfig` (point back to `MscrmControls.Grid.ReadOnlyGrid` or your customizer) → [`grid-customizer.md`](grid-customizer.md) |
| Customizer config lost after every push | `pac pcf push` PublishAll wipes `customcontroldefaultconfig` | Re-apply the config after each push (script it) → [`grid-customizer.md`](grid-customizer.md) |
| Deleted the control but the grid still uses it | Deleting `customcontrol` rows does NOT clear published entity metadata | Re-push the control or add `customcontroldefaultconfig` overrides → [`grid-customizer.md`](grid-customizer.md) |
| `property binds to field not allowed` in `customcontroldefaultconfig` | `EventName` used `usage="bound"` | Use `usage="input"` for grid-customizer config properties → [`grid-customizer.md`](grid-customizer.md) |
| Import blocked for size / control slow at runtime | Deployed a **development** build | Set `<PcfBuildMode>production</PcfBuildMode>` (or `--buildMode production`) → [`build-deploy-alm.md`](build-deploy-alm.md) |
| `context.webAPI` is undefined | Running in a **canvas app** (no Dataverse APIs) | Feed data via bound/input properties instead → [`lifecycle-and-events.md`](lifecycle-and-events.md) |
| Control flashes empty / throws on first render | `updateView` fired with null props before `init` data returned | Guard for null props, show a loading state → [`lifecycle-and-events.md`](lifecycle-and-events.md) |
| Handlers/leaks after repeated open-close | No cleanup in `destroy` | Remove handlers, close sockets, `unmountComponentAtNode` → [`lifecycle-and-events.md`](lifecycle-and-events.md) |
| Deployed code doesn't update in the player | Aggressive JS caching | Append `&forceReload=true` or hard-refresh → [`build-deploy-alm.md`](build-deploy-alm.md) |
