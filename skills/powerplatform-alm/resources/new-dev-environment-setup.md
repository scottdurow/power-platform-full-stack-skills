# New Dev Environment — Day-0 Setup

A sequential runbook for standing up a fresh **development** environment and connecting a dev machine to it. Run it once per new project.

> **Scope:** this is *environment* setup only. The custom **publisher/prefix**, the **solution**, the **preferred solution**, and naming/data-model conventions are **not** set here — they're defined later in the planning phase (see [§5](#5-handed-off-to-the-planning-phase)). This runbook applies the [ALM Golden Rules](../SKILL.md#the-alm-golden-rules); admin-portal feature toggles are detailed in [`../../dataverse-prerequisites/resources/admin-portal-settings.md`](../../dataverse-prerequisites/resources/admin-portal-settings.md); PAC CLI auth is in [`../../dataverse-prerequisites/SKILL.md`](../../dataverse-prerequisites/SKILL.md).

> **This runbook covers the `environment` and `environment-setting` resources** of the [Provisioning Standard](provisioning-standard.md). Declare the environment as a resource with inline params in `provision.manifest.yaml`, apply it idempotently, and record the resulting environment id + URL into `provision.state.yaml`. Enabling code apps ([§2](#2-turn-on-the-environment-settings-you-need)) is a **scripted `apply`** through the Power Platform API (see [`../../power-platform-api/SKILL.md`](../../power-platform-api/SKILL.md)); the steps that genuinely have **no** scripted or API path — the MCP master/preview governance switches — are `🔒 OUT-OF-BAND STEP`s: each carries a `why` and a mandatory `verify`, never left silent.

---

## 0. Choose the environment type

Never develop in the tenant **Default** environment, and never customize in test/prod (they receive managed solutions only). For a *dev* environment, pick:

| Type | Use when | Notes |
|---|---|---|
| **Developer** (Power Apps Developer Plan) | Solo / personal dev, learning, PR-style ALM | **Free**, single-user, owner-only, up to **3 per maker**, **2 GB** DB / 750 flow runs/mo. Apps show a maker banner and can't run/share as production. Can become a Managed Environment, but then end users need premium licenses. |
| **Sandbox** | Team-shared dev, anything feeding a pipeline | Non-production; supports **reset / copy / delete**; counts against tenant Dataverse capacity; secure with a security group. |
| **Production** | Not for dev | Only as the pipeline's final target. |

> Confirm you're pointed at the right tenant/environment before any change — see [dataverse-prerequisites Step 1b](../../dataverse-prerequisites/SKILL.md).

---

## 1. Create the environment

### Option A — Power Platform admin center (UI)

1. [PPAC](https://admin.powerplatform.microsoft.com/) → **Manage** → **Environments** → **New**.
2. First pane: **Name** (e.g. `Contoso CRM – Dev`), **Region** (match your users / data-residency), **Get new features early = Yes** (dev should get early-release so you catch changes before prod), **Type** (Developer / Sandbox), **Purpose**, **Add a Dataverse data store = Yes** *(can't be undone)*.
3. Second pane: **Language** (base language — **immutable**), **Currency** (base currency — hard to change later), **Enable Dynamics 365 apps** ⚠️ **leave *No* unless you're genuinely building on a first-party D365 app** — this choice is **irreversible** and installing D365 apps you don't need creates solution-dependency complications downstream. **Deploy sample apps and data = No**. **Security group** (now **required** — assign an Entra group to restrict access).

One environment holds exactly **one** Dataverse database.

### Option B — PAC CLI

```powershell
pac admin create --name "Contoso CRM - Dev" --type Developer `
  --region unitedstates --currency USD --language English --domain contosocrmdev
```

`--type` is one of `Developer | Sandbox | Production | Trial | Teams | SubscriptionBasedTrial`. `--domain` sets the org URL slug (`https://contosocrmdev.crm.dynamics.com`). Add `--async` for long provisioning.

### The desired-state resource (inline in the manifest)

Declare the environment as a resource in `provision.manifest.yaml` (the
[Provisioning Standard](provisioning-standard.md) `environment` resource) with its
params **inline**, so the create step is repeatable, not a one-off
command line. Secrets never live here — auth is ambient (`pac`/`az` login).

```yaml
schema: provision-manifest/v1
name: contoso-crm
resources:
  - id: env
    type: environment
    params:
      displayName: Contoso CRM - Dev
      type: Developer
      region: unitedstates
      currency: USD
      language: 1033
      domain: contosocrmdev
      provisionDataverse: true
      enableDynamics365Apps: false
    verify:
      probe: pac org who resolves against the created environment url
```

Apply queries before it acts (idempotent), then records
`environmentId` and `environmentUrl` as the `env` resource's outputs in
`provision.state.yaml` for everything downstream to consume.

### Option C — Developer Plan self-serve

[make.powerapps.com](https://make.powerapps.com) → environment picker → **Try it now**, or sign up at <https://aka.ms/PowerAppsDevPlan>. This auto-creates a **Developer** environment (up to 3 per maker). Admins can block this via [Control environment creation](https://learn.microsoft.com/power-platform/admin/control-environment-creation#developer-environments).

---

## 2. Turn on the environment settings you need

Set these programmatically right after provisioning:

- **Managed Environment** (recommended for team/pipeline dev; required for Pipelines + Solution Checker enforcement): `pac admin set-governance-config`.
- **Dataverse search** (required for relevance search and any M365 Copilot grounding): `pac env update-settings --name isexternalsearchindexenabled --value true`.
- **Enable Code Apps** — *only if the project ships a Power Apps code app.* This is **not** a Dataverse org setting, so `pac env update-settings`/`pac admin create` can't do it — but it **is** scriptable via the Power Platform API as the `powerApps_AllowCodeApps` environment management setting. Enable it with the shared [`power-platform-api`](../../power-platform-api/SKILL.md) skill (`Set-EnvironmentManagementSetting.ps1 -Settings @{ powerApps_AllowCodeApps = $true }`) — a delegated `EnvironmentManagement.Settings.ReadWrite` token acquired via a one-time app registration; for fleets use environment group rule #22. Skip enablement and `pac code push` fails with HTTP 403 *"The environment does not allow this operation for this Code app."* **Verify (mandatory):** `pac code list` succeeds against the environment with no 403. Full recipe: [`../../power-apps-code-apps/resources/overview.md`](../../power-apps-code-apps/resources/overview.md).
- **Get updates early** (recommended for dev): put the environment on the **Monthly** release channel (org column `releasechannel`) so it previews features first — or create it as *Get new features early* (early release cycle, at creation time).
- **Microsoft 365 Copilot in apps** — the tenant + search + app chain; identifiers and set-methods in [`admin-portal-settings.md`](../../dataverse-prerequisites/resources/admin-portal-settings.md) §B/§E.
- **AI app features** (M365 Copilot *Always*, form fill, AI charts) are settings-framework values — see [`admin-portal-settings.md`](../../dataverse-prerequisites/resources/admin-portal-settings.md) §E Goal 3.
- **Dataverse MCP server** for VS Code — see [§3](#3-enable-the-dataverse-mcp-server-for-vs-code).

> Discover the exact Organization-table column names with `pac env list-settings --filter <keyword>`. A couple of governance toggles (the MCP master/preview switch, the Dataverse-intelligence switch) have **no `pac`/API surface**; the full matrix of what's scriptable vs not is in [`admin-portal-settings.md`](../../dataverse-prerequisites/resources/admin-portal-settings.md) §D.

---

## 3. Enable the Dataverse MCP server (for VS Code)

The **Microsoft Copilot Studio** client is on by default; VS Code (GitHub Copilot) and other non-Microsoft clients must be enabled **per environment** — which is a Web API call, not a portal click. Full reference — app IDs, cost, security — is [`admin-portal-settings.md`](../../dataverse-prerequisites/resources/admin-portal-settings.md) §A.

1. **Enable the client via the Web API** — the allow-list is the Dataverse table **`allowedmcpclient`**; set `isenabled=true` on the row for your client:

   ```powershell
   # list seeded clients — match on applicationid (Entra app GUID) or the uniquename slug
   GET   {envUrl}/api/data/v9.2/allowedmcpclients?$select=name,uniquename,applicationid,isenabled
   # enable an existing client
   PATCH {envUrl}/api/data/v9.2/allowedmcpclients(<id>)   { "isenabled": true }
   ```

   Rows are **pre-seeded** and usually already enabled (`Microsoft GitHub Copilot App` → `aebc6443-…` for direct HTTP; `Dataverse MCP CLI tool` → `0c412cc3-…` for the `npx @microsoft/dataverse` proxy), so you typically just PATCH `isenabled=true` on the matching row.
2. **Tenant admin consent** (one-time, Entra) — required for the client app ID. Not a Dataverse API action; see [`admin-portal-settings.md`](../../dataverse-prerequisites/resources/admin-portal-settings.md) §A.3.

> The MCP server master switch is **on by default** (and the `/api/mcp_preview` preview switch off) — both are governance feature settings with no `pac`/API surface, so a normal setup leaves them as-is. Verified spec: [`admin-portal-settings.md`](../../dataverse-prerequisites/resources/admin-portal-settings.md) §E.

---

## 4. Connect your dev machine

Authenticate a **named** PAC CLI profile to the new environment (name it per environment so you never deploy to the wrong one):

```powershell
pac auth create --environment https://contosocrmdev.crm.dynamics.com --name contoso-dev
pac env who      # confirm the active environment
pac auth list    # review / switch profiles
```

- For **GitHub Copilot ↔ Dataverse MCP** in VS Code, add the `.vscode/mcp.json` server entry — see [`../../dataverse-solution-web-api/resources/mcp-server-setup.md`](../../dataverse-solution-web-api/resources/mcp-server-setup.md).
- Scaffold the repo now: a folder for the eventual unpacked solution and a `.gitignore` excluding `bin/`, `obj/`, `node_modules/`, `out/`, `*.zip`. The actual `pac solution clone` / `unpack` runs once the solution exists (next).

---

## 5. Handed off to the planning phase

These are defined **when the planner establishes the data model** — once, then reused everywhere. They are deliberately **not** part of environment setup:

- **Custom publisher + prefix** (2–8 lowercase, starts with a letter, e.g. `cnt`; avoid `cr`/`new`/`msft`). Once a publisher owns a component that ships **managed**, you can't change it — pick carefully and reuse the same publisher across every solution and environment.
- **The unmanaged solution** (immutable unique name, letters/numbers/underscores, never `_upgrade`, version `1.0.0.0`). Never build in the Default Solution — it can't be exported/versioned/deployed as a unit.
- **Preferred solution** — makes edits made *outside* a solution context land in your solution instead of the *Common Data Services Default Solution*.
  - It's a **per-maker** setting (each maker sets their own) and **requires the solution to already exist**, which is why it isn't an env-setup step.
  - **Can it be set via the Web API?** No — there's no documented/supported Dataverse Web API for the preferred solution; each maker sets it in the portal (**Solutions → Set preferred solution**). To also route new **canvas apps and cloud flows** into the preferred solution, enable the environment setting **Create new canvas apps and cloud flows in a Dataverse solution**.
- **Source control** — `pac solution clone` (or `export` + `unpack`) the solution into the repo folder and commit; Git is the source of truth. Use PAC CLI (not native Git integration) for code-first artifacts (Code Apps, Power Pages code sites, plugin assemblies). See [../SKILL.md Step 4](../SKILL.md).
- **Environment variables + connection references** for anything environment-specific; a deployment settings file per target. See [../SKILL.md Step 8](../SKILL.md).
- **Naming conventions** — publisher prefix `cnt`, solution `Cnt_Project`, tables/columns `cnt_<entity>`.

---

## Day-0 checklist (environment only)

- [ ] Env **type** chosen (Developer for solo, Sandbox for team); not the Default env.
- [ ] Environment created **with Dataverse**, correct **region / language / currency**, **security group** assigned, **Enable Dynamics 365 apps** decided deliberately (irreversible).
- [ ] **Managed Environment** + **Dataverse Search** turned on as needed.
- [ ] **Dataverse MCP** client enabled for VS Code (Web API PATCH `isenabled=true` on `allowedmcpclient`) + tenant admin consent; **M365 Copilot** chain per [`admin-portal-settings.md`](../../dataverse-prerequisites/resources/admin-portal-settings.md).
- [ ] **PAC CLI** auth profile created; repo scaffolded with `.gitignore`.

> **Deferred to the planning phase:** custom publisher/prefix, the unmanaged solution, the preferred solution, source-control unpack, environment variables/connection references, and naming conventions.

---

## Sources

- Microsoft Learn — [Create and manage environments in PPAC](https://learn.microsoft.com/power-platform/admin/create-environment), [Manage sandbox environments](https://learn.microsoft.com/power-platform/admin/sandbox-environments), [Create a developer environment](https://learn.microsoft.com/power-platform/developer/create-developer-environment), [Power Apps Developer Plan](https://learn.microsoft.com/power-platform/developer/plan), [pac admin create](https://learn.microsoft.com/power-platform/developer/cli/reference/admin#pac-admin-create).
- Microsoft Learn — [Create a solution](https://learn.microsoft.com/power-apps/maker/data-platform/create-solution), [Solution concepts (publisher & prefix)](https://learn.microsoft.com/power-platform/alm/solution-concepts-alm#solution-publisher), [ALM basics](https://learn.microsoft.com/power-platform/alm/basics-alm), [pac solution init](https://learn.microsoft.com/power-platform/developer/cli/reference/solution#pac-solution-init).
- Microsoft Learn — [Set the preferred solution](https://learn.microsoft.com/power-apps/maker/data-platform/preferred-solution), [Configure the Dataverse MCP server](https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-mcp-disable), [allowedmcpclient table reference](https://learn.microsoft.com/power-apps/developer/data-platform/reference/entities/allowedmcpclient).
