---
name: power-platform-api
description: How to authenticate to and call the Power Platform API (api.powerplatform.com) — the management control plane for environments and environment settings. Covers the one-time Entra app registration, delegated (interactive) and service-principal (confidential) tokens for scope https://api.powerplatform.com/.default, and the Environment Management Settings endpoint used to toggle settings such as powerApps_AllowCodeApps (enable Power Apps code apps). Reference this from any skill that needs to set an environment setting programmatically instead of clicking it in the admin center. Triggers on "power platform api", "api.powerplatform.com", "environment management settings", "powerApps_AllowCodeApps", "enable code apps programmatically", "programmability", "power platform api token".
user-invocable: false
---

# Power Platform API

Shared reference for calling the **Power Platform API** (`https://api.powerplatform.com`)
— the tenant/environment **management control plane**. Use it whenever a skill needs
to read or change an **environment-level management setting** (for example, enabling
Power Apps code apps) that has no `pac` command and is **not** a Dataverse
`organization`-table setting.

This skill exists so every other skill uses **one** documented, official technique
for Power Platform API auth and calls, instead of each inventing its own. It is a
reference skill — other skills point at it and name the setting they want to change.

## When to use this API (vs. the alternatives)

| You want to… | Use |
|---|---|
| Change an **environment management setting** (`powerApps_AllowCodeApps`, SAS restrictions, …), list/create environments | **Power Platform API** — this skill |
| Change a Dataverse **`organization`** setting (audit, search, plugin trace) or a SettingList value | Dataverse Web API / `pac env update-settings` — see [`../dataverse-prerequisites/SKILL.md`](../dataverse-prerequisites/SKILL.md) |
| Register/push solutions, plugins, PCF, code apps, pages | the `pac` CLI (deploy phase) |

Key facts:

- **Base URL:** `https://api.powerplatform.com`
- **Token scope:** `https://api.powerplatform.com/.default`
- **Power Platform API app (client) GUID:** `8578e004-a5c6-46e7-913e-12f58912df43`
- **Settings needs two delegated scopes:** `EnvironmentManagement.Settings.Read` **and**
  `.ReadWrite` — write-only makes the write land but **403s** the read-back. The GET
  response is also wrapped and PascalCased. Full detail in
  [`resources/authentication.md`](resources/authentication.md) (scopes) and
  [`resources/environment-management-settings.md`](resources/environment-management-settings.md)
  (response shape).
- Uses **delegated** permissions; a stock `pac`/`az` token lacks these scopes (→ **403**),
  so a **one-time app registration** (created once per tenant by an admin) plus a delegated
  sign-in is required.

## How to authenticate

One-time setup (app registration + admin consent) and every token flow — interactive
delegated (a developer/admin is present) and confidential service-principal (CI /
automation) — are in **[`resources/authentication.md`](resources/authentication.md)**.

## How to call it — environment management settings

The endpoint, verbs (`GET` / `POST` / `PATCH`), `api-version`, the
`powerApps_AllowCodeApps` recipe, the read-back verify, and the table of known setting
keys are in
**[`resources/environment-management-settings.md`](resources/environment-management-settings.md)**.

## Reusable helper

[`scripts/Set-EnvironmentManagementSetting.ps1`](scripts/Set-EnvironmentManagementSetting.ps1)
acquires a token (or accepts one), writes one or more environment management settings
(create-then-update), and reads them back to verify. Example — enable code apps:

```powershell
./scripts/Set-EnvironmentManagementSetting.ps1 `
  -EnvironmentId $envId `
  -Settings @{ powerApps_AllowCodeApps = $true } `
  -ClientId $appRegClientId -TenantId $tenantId -Interactive
```

## Referenced by

- `power-apps-code-apps` — enabling code apps (`powerApps_AllowCodeApps`).
- `powerplatform-alm` — the `environment-setting` provisioning provider writes
  management settings through this API (see
  [`../powerplatform-alm/resources/provisioning-standard.md`](../powerplatform-alm/resources/provisioning-standard.md)).
