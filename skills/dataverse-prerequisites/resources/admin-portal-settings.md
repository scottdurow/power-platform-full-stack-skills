# Admin Portal Environment Settings — Dataverse MCP & M365 Copilot

The tenant/environment settings an administrator must turn on **before** apps can use Microsoft 365 Copilot or a developer can reach the Dataverse MCP server from VS Code. These live across three portals:

| Portal | URL | Typical role needed |
|---|---|---|
| Power Platform admin center (PPAC) | <https://admin.powerplatform.microsoft.com/> | Power Platform Administrator (or Dynamics 365 Administrator) |
| Microsoft 365 admin center | <https://admin.cloud.microsoft/> | Global Administrator or AI Administrator |
| Teams admin center | <https://admin.teams.microsoft.com/> | Teams Administrator (only for deploying an app as a declarative agent) |

> Most of these are **environment-scoped** — you must repeat them in every environment (dev / test / prod). The tenant-level ones (admin consent, the M365 admin center toggle) are one-time.
>
> **Set them programmatically.** Where a setting has a `pac` CLI or Web API surface, this doc leads with that command — no manual portal walkthroughs. Only two governance toggles are PPAC-only (flagged where they occur). Verified identifiers are in [§E](#e-required-settings-spec-verified).

---

## A. Enable the Dataverse MCP server for VS Code (GitHub Copilot / Claude / CLI)

Lets GitHub Copilot in VS Code (and other non‑Microsoft MCP clients) query/write Dataverse via `https://<org>.crm.dynamics.com/api/mcp`. The **Microsoft Copilot Studio** client is allowed by default; every **other** client (including VS Code) must be explicitly enabled per environment.

### A.1 — Enable the client (Web API)

The allow-list is the OrganizationOwned Dataverse table **`allowedmcpclient`** (entity set `allowedmcpclients`). Enable a client by setting `isenabled=true` on its row — no UI required:

```powershell
# list seeded clients — match on applicationid (the Entra app GUID) or the uniquename slug
GET   {envUrl}/api/data/v9.2/allowedmcpclients?$select=name,uniquename,applicationid,isenabled

# enable an existing client — flip its Is Enabled toggle
PATCH {envUrl}/api/data/v9.2/allowedmcpclients(<allowedmcpclientid>)
{ "isenabled": true }

# add a missing client (applicationid = the Entra app GUID; uniquename = a slug you choose)
POST  {envUrl}/api/data/v9.2/allowedmcpclients
{ "name": "Dataverse MCP CLI tool", "uniquename": "dataversemcpcli", "applicationid": "0c412cc3-0dd6-449b-987f-05b053db9457", "isenabled": true }
```

| Connection method | Client (`name` / `uniquename`) | `applicationid` |
|---|---|---|
| Direct HTTP from VS Code (`"type":"http"`, `…/api/mcp`) — recommended | `Microsoft GitHub Copilot App` / `microsoftgithubcopilot` | `aebc6443-996d-45c2-90f0-388ff96faa56` |
| Local proxy (`npx @microsoft/dataverse`) | `Dataverse MCP CLI tool` / `dataversemcpcli` | `0c412cc3-0dd6-449b-987f-05b053db9457` |

Columns that matter: `name`, `uniquename` (a friendly slug — **not** the app ID), **`applicationid`** (the Entra app GUID), `isenabled`. In a real environment the rows are **pre-seeded and already enabled**, so you usually just verify `isenabled=true` on the matching row (`pac env fetch` reads the table).

### A.2 — Master & preview toggles (governance)

The **master** *Allow MCP clients to interact with Dataverse MCP server* switch (**On by default**) and the **preview** `/api/mcp_preview` switch are governance feature settings with **no Dataverse column, `settingdefinition`, or `pac` surface** — they're changeable only in PPAC. A normal setup never touches them: leave the master on and enable clients via A.1.

### A.3 — Grant tenant admin consent (one-time per tenant)

A tenant admin (Global Admin or Privileged Role Admin) must consent to the client app once:

```
https://login.microsoftonline.com/{TENANT_ID}/adminconsent?client_id={CLIENT_ID}
```

Use `aebc6443-996d-45c2-90f0-388ff96faa56` (GitHub Copilot, direct HTTP) or `0c412cc3-0dd6-449b-987f-05b053db9457` (Dataverse CLI proxy). Find `{TENANT_ID}` with `az account show --query tenantId -o tsv`.

### A.4 — Other requirements

- **Managed Environment** is required only if you govern MCP through [Advanced connector policies](https://learn.microsoft.com/power-platform/admin/advanced-connector-policies).
- **Security roles apply.** The MCP server respects Dataverse security roles and row‑level security — each user needs at least one security role in the environment; they only see tables/rows their role permits. No MCP‑specific access control is needed.
- **Cost.** From **December 15, 2025**, Dataverse MCP tools are metered when called by AI agents built **outside** Microsoft Copilot Studio (i.e. the VS Code path), **unless** the user has a qualifying Dynamics 365 Premium license or a Microsoft 365 Copilot User Subscription License (USL).
- The allow‑list applies only to the `/api/mcp` agent entrypoint; MCP‑named custom APIs are ordinary Dataverse APIs and aren't restricted by this setting.

The full client config (`.vscode/mcp.json` / `~/.copilot/mcp-config.json`), validation, and troubleshooting are in [`../dataverse-solution-web-api/resources/mcp-server-setup.md`](../dataverse-solution-web-api/resources/mcp-server-setup.md).

---

## B. Surface Dataverse app data in Microsoft 365 Copilot

Enables the **Copilot → Chat** pane inside model-driven (and canvas, preview) apps so users can ask natural-language questions grounded in Dataverse. It's a **chain** — every link is required, and it's read-only today:

1. **Dataverse data available in Microsoft 365 Copilot** — a Microsoft 365 tenant setting.
2. **Dataverse search** on — grounding relies on the search index.
3. **Allow data availability in Microsoft 365 Copilot** (Dataverse intelligence / Work IQ).
4. **M365 Copilot chat agent** enabled for the environment.
5. **M365 Copilot in the app** enabled — per app, or for all apps in the environment.

The exact identifier, required value, and **programmatic** set-method for each link are in the [§E spec](#e-required-settings-spec-verified). In short: Dataverse search is `pac env update-settings --name isexternalsearchindexenabled --value true`; the app toggle is the settings-framework value `m365copilotmodelappenabled` (`2` = all apps, or per app in the app's **Features**); the M365-tenant toggle is set via the Microsoft 365 admin center / Microsoft Graph; the Dataverse-intelligence toggle is a PPAC governance setting with no API.

**Licensing & capacity:**

- Users need a **Microsoft 365 Copilot license**; for a Power Apps app also a **Power Apps premium** license (or, for a Dynamics 365 app, a **Dynamics 365 Enterprise/Premium** license — full Work IQ still needs the M365 Copilot license).
- Grounding relies on **Dataverse Search indexes**, which increases Dataverse **capacity** consumption — confirm sufficient database capacity.

**Gotchas:**

- After enabling the M365 tenant toggle (#1), allow **up to ~1 hour** for propagation.
- In some EU / works‑council regions (e.g. Germany, France, Sweden) Dataverse may be **disabled by default** in Copilot; users see *"Disabled by your organization's administrator."*
- Model‑driven M365 Copilot is **read‑only** and **not available in the Power Apps mobile app**; to take actions, ground a custom agent instead.

---

## C. Deploy an app as a declarative agent in Microsoft 365 Copilot

If instead you're shipping a Power Apps **Custom MCP App as a declarative agent** (its own agent in M365 Copilot chat, with built‑in CRUD widgets and optional custom tools), the environment plumbing is different — the agent ZIP is uploaded and approved in the **Teams admin center**, and users must be allowed to install custom agents.

See the [`power-apps-declarative-agent`](../power-apps-declarative-agent/SKILL.md) skill (Phase 4 covers the one verified Teams Admin Center upload path).

---

## D. Scripting these settings (pac CLI / Web API)

Much of the **environment-level** setup is automatable, but the settings live in different stores, so no single command does all of it. Match the tool to the store:

| Setting | Automate with | Notes |
|---|---|---|
| Create the environment | **`pac admin create`** | type, region, currency, language, domain |
| Managed Environment | **`pac admin set-governance-config`** | enable / disable / edit |
| Feature toggles stored on the **Organization table** (e.g. **Dataverse search**) | **`pac env update-settings --name <col> --value <val>`** | Only Organization-table columns are settable this way. **Discover the exact column first** with `pac env list-settings --filter <keyword>` (e.g. the relevance/Dataverse-search flag `isexternalsearchindexenabled`). |
| **Enable a specific MCP client** (§A.1) | **Web API** on the `allowedmcpclient` table | Not a `pac env` org setting — it's a table *row*. Read it with `pac env fetch`; write with the Web API (see §A.1). |
| **Dataverse data available in Microsoft 365 Copilot** (§B #1) | **M365 admin center / Microsoft Graph** | A Microsoft 365 Copilot **tenant** setting — NOT a Dataverse org column, and NOT reachable by `pac admin update-tenant-settings`. |
| **Tenant admin consent** (§A.3) | **Microsoft Entra** (admin-consent URL) | Not a Dataverse/PAC action. |
| Power Platform **tenant** governance settings | **`pac admin update-tenant-settings`** | e.g. `powerPlatform.*` — a different store from both the org table and M365 Copilot settings. |

**Rule of thumb:** environment creation + Managed Environment + Organization-table feature flags → **`pac`**; MCP client enablement → **Web API**; the M365-admin-center Copilot toggle and Entra consent → **their own portals/Graph**. The MCP master/preview toggles and several Copilot feature switches may or may not surface as Organization-table columns in your region — always run `pac env list-settings --filter <keyword>` to confirm before scripting, and fall back to PPAC if the toggle isn't exposed. See §E for the verified identifiers.

---

## E. Required-settings spec (verified)

Exact identifiers and required values, **verified by querying a live environment** (`pac env list-settings` + Web API, 2026-07-09). Use this to drive an automated provisioning script and to know which settings have no scriptable Dataverse surface.

### Goal 1 — Dataverse MCP server reachable from VS Code

| Requirement | Store | Identifier | Required value | Set via |
|---|---|---|---|---|
| MCP server master toggle | PPAC feature setting (governance) | *no org-table column, no `settingdefinition`* | On (default) | **PPAC only** — Features → Dataverse Model Context Protocol |
| MCP preview endpoint (`/api/mcp_preview`) | PPAC feature setting | *(as above)* | Off unless needed | PPAC only |
| Enable GitHub Copilot client | `allowedmcpclient` row | `applicationid` = `aebc6443-996d-45c2-90f0-388ff96faa56` (uniquename `microsoftgithubcopilot`) | `isenabled` = `true` | Web API PATCH |
| Enable Dataverse CLI client (proxy) | `allowedmcpclient` row | `applicationid` = `0c412cc3-0dd6-449b-987f-05b053db9457` (uniquename `dataversemcpcli`) | `isenabled` = `true` | Web API PATCH |
| Tenant admin consent | Microsoft Entra | client app ID | consented | Entra admin-consent URL (§A.3) |
| Developer has a security role | Dataverse | `systemuserroles` | ≥ 1 role | PPAC / Web API |

> Seeded `allowedmcpclient` rows observed in a live env (all `isenabled=true` by default): `Microsoft GitHub Copilot App`, `Microsoft Copilot Studio App`, `Dataverse MCP CLI tool`, `Agent 365 Tools`, `Microsoft Cowork`, `vibepowerapps`. In practice you usually only **verify** `isenabled=true` on the row you need rather than create one.

### Goal 2 — Dataverse data in Microsoft 365 Copilot (apps)

| Requirement | Store | Identifier | Required value | Set via |
|---|---|---|---|---|
| Dataverse search | Organization table | `isexternalsearchindexenabled` | `true` | **`pac env update-settings`** / Web API PATCH `organization` |
| M365 Copilot in model-driven apps | Settings framework | `settingdefinition` `m365copilotmodelappenabled` (default `0`) | `1` On / `2` **Always (all apps)** | settings framework — see Goal 3 |
| Allow data availability in M365 Copilot (Dataverse intelligence, preview) | PPAC feature setting | *no org-table column* | On | **PPAC only** — Features → Dataverse intelligence |
| Dataverse data available in Microsoft 365 Copilot | Microsoft 365 Copilot **tenant** setting | *not stored in Dataverse* | Enabled (All users / groups) | **M365 admin center / Graph** |

> Confirmed **not** scriptable via `pac env`/Dataverse in the queried environment: the MCP master/preview toggles and the Dataverse-intelligence toggle (neither appears as an org column or a `settingdefinition`), and the M365-admin-center Copilot toggle (a Microsoft 365 setting, not a Dataverse one). Re-verify per environment/region, since feature availability varies.

### Goal 3 — AI app features and early updates

The model-driven-app AI features are **settings-framework** values (`settingdefinition`), verified in a live env. Set each as a **setting environment value** (all apps) or **setting app value** (per app) — deploy it as a solution component (ALM), write it via the Web API on the setting value, or use the [client API](https://learn.microsoft.com/power-apps/developer/model-driven-apps/clientapi/get-update-setting-value-using-code). They are **not** `pac env` org columns. Data type `0` = Number, `2` = Yes/No.

| Feature | `settingdefinition` | Required value | Notes |
|---|---|---|---|
| M365 Copilot in model-driven apps | `m365copilotmodelappenabled` | `1` = On, `2` = **Always / all apps** (default `0`) | App designer **Settings → Features** exposes Off / On / Always |
| Form fill assist toolbar | `FormFillBarUXEnabled` | on (default `0`) | AI form fill assistance; also enable the column's **Allow form fill assistance** property |
| Form fill file upload / smart paste | `FormFillFileUploadEnabled` | on (default `0`) | file / clipboard suggestions in the toolbar |
| AI charts (visualize data in a view) | `NLChartDataVisualizationSetting` | `1` = on (default `1`) | "Allow AI to generate charts to visualize the data in a view" |

**Get updates early** is an environment property, in two parts:

| Requirement | Identifier | Required value | Set via |
|---|---|---|---|
| Early **release cycle** env (First Release / Station 1) | env infrastructure property | early | chosen at **creation** only — *Get new features early* (supported regions); shows as **Early** in the Release cycle column |
| Early-access **release channel** | org column `releasechannel` (+ `releasecadence`) | `Monthly channel` | shows via `pac env list-settings`; a governed value — confirm write with `pac env update-settings` before scripting |

> The AI-feature `settingdefinition` names, data types, and defaults were read from a live env; the `NLChart*` visualization settings are `ishidden` platform settings, so prefer the app designer **Settings → Features / Upcoming** or an ALM solution component over hand-writing rows.

---

## Quick checklist

MCP-in-VS-Code:

- [ ] Master *Allow MCP clients* switch is On (default; PPAC governance — no API).
- [ ] The right `allowedmcpclient` row has `isenabled=true` (GitHub Copilot for direct HTTP, Dataverse CLI for the proxy) — Web API PATCH.
- [ ] Tenant admin consent granted once for that client ID.
- [ ] Each developer has a Dataverse security role in the environment.

M365 Copilot in apps:

- [ ] Tenant: *Dataverse data available in Microsoft 365 Copilot* on (M365 admin center / Graph).
- [ ] `isexternalsearchindexenabled = true` (Dataverse search).
- [ ] Copilot + Dataverse-intelligence env feature settings on (PPAC governance — no API).
- [ ] `m365copilotmodelappenabled` = `2` (Always / all apps) or per app; app published.
- [ ] Users licensed (M365 Copilot + Power Apps premium / D365) and capacity available.

AI app features & early updates (optional — Goal 3):

- [ ] Form fill (`FormFillBarUXEnabled` / `FormFillFileUploadEnabled`) + column *Allow form fill assistance* where needed.
- [ ] AI charts (`NLChartDataVisualizationSetting = 1`).
- [ ] Dev env on the **Monthly** release channel (`releasechannel`) or created as *Get new features early*.

---

## Sources

- Microsoft Learn — [Configure the Dataverse MCP server for an environment](https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-mcp-disable), [Connect from non‑Microsoft clients](https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-mcp-other-clients), [Preview tools](https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-mcp-preview-tools), [MCP FAQ](https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-mcp-faq).
- Microsoft Learn — [Manage feature settings](https://learn.microsoft.com/power-platform/admin/settings-features) (Dataverse Model Context Protocol, Dataverse intelligence, Copilot, Search sections).
- Microsoft Learn — [What is Dataverse intelligence?](https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-intelligence), [Add Microsoft 365 Copilot in model-driven apps](https://learn.microsoft.com/power-apps/maker/model-driven-apps/add-microsoft-365-copilot), [in canvas apps (preview)](https://learn.microsoft.com/power-apps/maker/canvas-apps/microsoft-365-copilot-canvas-app).
- Microsoft Learn — [Use settings (setting definitions / environment values)](https://learn.microsoft.com/power-apps/maker/data-platform/create-edit-configure-settings), [AI form fill assistance](https://learn.microsoft.com/power-apps/user/form-filling-assistance), [Visualize data in a view with AI](https://learn.microsoft.com/power-apps/user/visualize-data-in-copilot), [Opt in to early access updates](https://learn.microsoft.com/power-platform/admin/opt-in-early-access-updates), [Early release cycle environments](https://learn.microsoft.com/power-platform/admin/early-release).
- Microsoft Learn — [pac env (list-settings / update-settings)](https://learn.microsoft.com/power-platform/developer/cli/reference/env), [pac admin (create / set-governance-config / update-tenant-settings)](https://learn.microsoft.com/power-platform/developer/cli/reference/admin), [Read and update environment settings (Organization table)](https://learn.microsoft.com/power-apps/developer/data-platform/organization-table), [Configure Dataverse search](https://learn.microsoft.com/power-platform/admin/configure-relevance-search-organization).
