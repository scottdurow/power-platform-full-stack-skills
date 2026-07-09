# Build, deploy & ALM

> Reference for the [`power-apps-pcf`](../SKILL.md) skill.
>
> **Read this when:** building and pushing a control, avoiding the dev-build trap, or packaging controls into a versioned solution for release.

## Build & push (dev loop)

```bash
npm run build                       # produces bundle + regenerates generated/ManifestTypes.d.ts
pac pcf push --publisher-prefix contoso
```

`pac pcf push` builds, packages the control into a temporary solution, imports it, and runs **PublishAll**. It takes ~1–2 minutes. The Power Apps player caches component JS aggressively — append `&forceReload=true` (or hard-refresh) to see updated code.

> **Confirm before `pac pcf push` to a shared/production environment** — it imports a solution and publishes. For iterative work, prefer a dev environment.

## Deploy a PRODUCTION build, not a dev build

By default `pac pcf push` and `npm run build` produce a **development** build — it's large, slower at runtime, and can be **blocked from import** for size. Set `<PcfBuildMode>production</PcfBuildMode>` in the `.pcfproj` so `pac pcf push` emits a release build:

```xml
<PropertyGroup>
  <Name>my-control</Name>
  <OutputPath>$(MSBuildThisFileDirectory)out\controls</OutputPath>
  <PcfBuildMode>production</PcfBuildMode>
</PropertyGroup>
```

Or build the release bundle directly with `npm run build -- --buildMode production`. This is easy to forget without an automated pipeline — bake it into the `.pcfproj` so every push is a release build.

## Solution packaging (ALM)

`pac pcf push` deploys one control into a temporary / `--solution-unique-name` solution — fine for dev. For repeatable, versioned releases, add the control to a solution project:

1. `pac solution init` — create a `.cdsproj` solution project.
2. `pac solution add-reference <pcfproj>` — one `.cdsproj` can reference **many** controls (each `pcfproj` holds exactly one control).
3. `msbuild` — build the solution; produce a **managed** solution for any non-dev environment (test/UAT/prod), unmanaged only in the control's own dev environment.

Bump the control `version` in the manifest on every change so the platform picks up the update. See the **powerplatform-alm** skill for the wider environment/pipeline strategy.
