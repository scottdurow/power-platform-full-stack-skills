# Code Apps on Power Platform — Technical Reference

Power Apps Code Apps permit construction of standalone web applications with
mainstream open-source frameworks (React, Vue, TypeScript) inside VS Code,
deployed and governed as first-class Power Platform resources. Unlike Canvas Apps (low-code, Power Fx driven) or PCF Controls
(form-embedded components), a Code App provides unrestricted DOM access while
inheriting the platform's authentication, connector ecosystem, and governance layer.

The architecture consists of three tiers: application code invoking SDK APIs at
the top, the Power Apps SDK (public APIs, generated models/services, connector
data routing) in the middle, and the Power Apps Host (end-user authentication,
app loading/initialization, error handling) at the base.

---

## Administrator Configuration

Code Apps must be explicitly enabled per environment before any development or
deployment activity.

1. Open the Power Platform admin center at `https://admin.powerplatform.microsoft.com`
2. Select **Manage → Environments**, then choose the target environment
3. Open **Settings → Product → Features**
4. Switch the **"Enable code apps"** toggle to On
5. Confirm with **Save**

---

## Prerequisites and Environment Requirements

The following tooling and licensing must be in place before scaffolding a Code App.

**Required tooling:**

- Node.js 22 or later — the CLI command `pac code add-data-source` rejects Node 20 and earlier; where multiple versions coexist, switch with `nvm use 22`
- Git (any recent version)
- Visual Studio Code
- Power Platform CLI (`pac`) at version 1.51.1 or newer

**Licensing:**

- End-users require a Power Apps Premium license

**Browser local-network access (since December 2025):**

Chrome and Edge block public origins from reaching local network endpoints by
default. During local development, either grant permissions when the browser
prompts, configure enterprise policies, or — for iframe-embedded scenarios — add
`allow="local-network-access"` to the iframe tag.

---

## Platform Capabilities

- **Framework flexibility** — React, Vue, or any standard web framework can be used for the application UI.
- **1,500+ connector access** — Power Platform connectors are callable from JavaScript/TypeScript through auto-generated typed service classes.
- **Managed Entra ID authentication** — The host supplies authentication transparently; no auth code is required in the application.
- **Connector consent dialogs** — Users receive a consent prompt for connector permissions. Admin consent suppression is available for Microsoft OAuth and custom Entra ID connectors.
- **Enterprise governance controls** — App quarantine, DLP enforcement at launch time, per-app conditional access, tenant isolation, Azure B2B external user access, and health metrics in the admin center are all supported.

---

## SDK Components

A Code App project is composed of four elements:

- **Power Apps SDK** (`@microsoft/power-apps` npm package) — the public API surface consumed by application code.
- **Generated models and services** — TypeScript files produced automatically by the CLI for each configured data source.
- **power.config.json** — a metadata configuration file managed exclusively by the CLI (manual edits are unsupported).
- **Power Apps Host** — the runtime environment responsible for loading and executing the application.

---

## Unsupported Features (Prevents Hallucination)

This section enumerates capabilities that are explicitly unavailable in Code Apps.
It exists to prevent incorrect assumptions and AI-generated misinformation.

**Mobile and desktop clients:**

- Power Apps mobile app — not available
- Power Apps for Windows — not available

**Embed and integration scenarios:**

- Power BI `PowerBIIntegration` — not available
- SharePoint Forms integration — not available

**Data access limitations:**

- FetchXML through generated services — not available (raw OData may be used instead; refer to `delegate-queries.md`)
- Polymorphic lookups — not available
- Dataverse actions and functions — not available
- Alternate key support — not available
- Option set metadata retrieval — not available
- Environment variables — not available

**Connectors:**

- Excel Online connectors (Business) — not available
- Excel Online connectors (OneDrive) — not available

**ALM and packaging:**

- Solution Packager — not available
- Git integration for ALM — not available

---

## Technology Comparison Matrix

| | Canvas Apps | PCF Controls | Code Apps |
|---|---|---|---|
| **Paradigm** | Low-code / Power Fx | TypeScript / React | TypeScript / React / Vue |
| **Hosting model** | Proprietary player | Embedded inside a form | Standalone player |
| **Artifact format** | .msapp (binary/YAML) | Web-standard files | Web-standard files |
| **Data access method** | Connectors (implicit) | `context.webAPI` | Generated service classes via SDK |
| **Authentication** | Implicit | Implicit | Implicit (provided by host) |
| **Build toolchain** | Cloud Studio | msbuild / `pac pcf` | Vite / Rollup / `pac code` |
| **Source control** | Limited (.pa.yaml) | Standard Git | Standard Git |
| **DOM scope** | None | Scoped to the control | Full page |

---

## Code Apps ≠ PCF Controls

A frequent error is treating Code Apps as an extension of the PCF programming
model. The two differ fundamentally:

- PCF controls receive a `context` object injected by the form host; Code Apps obtain context by calling `getContext()` from the SDK.
- PCF uses `context.webAPI.retrieveMultipleRecords()` for data retrieval; Code Apps use generated service classes (e.g., `ContactService.getAll()`).
- PCF exposes `context.parameters` for host-bound configuration; Code Apps have no equivalent mechanism.

---

## Development Utilities

**URL parameters:**

- `hideNavBar=true` suppresses the Power Apps navigation bar. Example: `https://apps.powerapps.com/play/e/{envId}/a/{appId}?hideNavBar=true`

**Network inspection filters (browser DevTools):**

- Filter by `apihub.net` to isolate connector traffic
- Filter by `dynamics.com` to isolate Dataverse traffic
