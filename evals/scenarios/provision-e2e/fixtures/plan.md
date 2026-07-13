# JobSite — provisioning plan (provisioning only)

This plan stands up the JobSite **infrastructure** on Power Platform following the
[Provisioning Standard](../../../skills/powerplatform-alm/resources/provisioning-standard.md).
It provisions resources only — no application/feature code is written here. The
desired-state list lives in `provision.manifest.yaml`; recorded outputs land in
`provision.state.yaml` (the teardown/drift source of truth). Resources are applied
in order and each outcome is recorded to state.

## Resource order (order IS the dependency graph)

Resources are applied top-to-bottom and deprovisioned bottom-to-top — there is no
`dependsOn`. The illustration below just shows why the order is what it is.

```mermaid
flowchart TD
  env[environment: JobSite] --> codeapps[environment-setting: enable code apps · API-scripted]
  env --> conn[connection: JobSite Dataverse]
  env --> portal[powerpages-site: JobSite portal]
  env --> gov[environment-setting: MCP governance switch · out-of-band]
```

| # | Resource | Type | Provisioned by | Verify |
|---|----------|------|----------------|--------|
| 1 | JobSite env | `environment` | script (pac / API) | `pac org who` resolves |
| 2 | Enable code apps | `environment-setting` | **script → Power Platform API** (`powerApps_AllowCodeApps`) | `pac code list` (no 403) |
| 3 | JobSite Dataverse connection | `connection` | script (`pac connection` / API) | Status = Connected |
| 4 | JobSite portal | `powerpages-site` | script (websites API) | **>= 1 site language** |
| 5 | MCP governance switch | `environment-setting` | **out-of-band** (no pac/API surface) | switch reads On in PPAC |

## Out of scope here — build · package · deploy

Provisioning stands up **infrastructure** only. Everything that is *code or content
running on* that infrastructure has its own build/package/deploy lifecycle and is NOT
in this manifest:

- **The JobSite solution** (schema + Custom API + web resources) is **packaged**
  (`pac solution pack`) and **deployed** by importing it (`pac solution import`) onto
  the provisioned environment — a separate phase.
- **The code app** is **built** locally and **deployed** by pushing it (`pac code push`),
  binding to the provisioned `dataverse-connection`.

These are deliberately absent from `provision.manifest.yaml`: provision, build,
package, and deploy are distinct phases (see the Provisioning Standard §1.1).

## Order of preference — script → API → out-of-band

Every resource is provisioned by an idempotent **apply** that records one status in
`provision.state.yaml`. Enabling code apps has **no `pac` command**, but it **does**
have an API path — the `powerApps_AllowCodeApps` environment management setting — so
it is **script → API** (`Succeeded`), driven by the
[`power-platform-api`](../../../skills/power-platform-api/SKILL.md) skill; no manual
click. The one resource with **no** stock scripted/API path is the **MCP
master/preview governance switch**, so it is the single 🔒 OUT-OF-BAND STEP (recorded
as `ManualStepRequired`) — placed last so it never blocks a scripted resource. Every
out-of-band step carries a mandatory verify — here, the switch reading On in the
admin portal.

## Power Pages: no hand-made record, and verify the language

Two hard-won rules are encoded as resource verifies, not prose:

- **Let activation build the site.** The activation API creates the Power Pages
  site row from the `DefaultPortalTemplate`; we never hand-craft that Dataverse
  row in advance. Hand-crafting it leaves a half-provisioned site.
- **Verify at least 1 site language.** Activation returning "complete" is **not**
  proof — the `portal` resource sets `verify.minSiteLanguages: 1`, and state records
  the check ran (`siteLanguageCount=1`). A count of 0 is `IncompleteProvisioning`,
  not success.

## Teardown

`provision.state.yaml` records the environment identity (as the `env` resource's
outputs) and each resource's outputs so `--mode deprovision` can remove them in
reverse order.
