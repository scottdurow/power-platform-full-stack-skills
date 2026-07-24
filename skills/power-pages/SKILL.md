---
name: power-pages
description: Expert guidance for creating, deploying, and managing Power Pages code sites. Uses React with Vite for the frontend, with Dataverse integration, Web API access, authentication, server logic, and deployment. For website design and theming, use the `ui-website` skill. Triggers on "power pages", "code site", "create a portal", "deploy site", "activate site", "power pages web api", "table permissions", "web roles", "site settings", "power pages auth", "power pages seo", "power pages datamodel", "power pages sample data", "local dev power pages", "connect localhost to dataverse", "server logic", "server-side code", "backend logic", "elevated privileges", "bypass cache", "power pages transactional", "call external API from server", "audit permissions", "check permissions", "validate permissions", "permission audit", "403 error", "client api", "$pages", "form controls", "client script", "copilot agent api", "pages agent", "SendActivity", "onPagesClientApiReady".
user-invocable: true
---

# Power Pages Code Site Skill

You are an expert in creating, deploying, and managing Power Pages code sites using React with Vite. You guide developers through the full lifecycle — from scaffolding a new site to deploying it, setting up data models, authentication, Web API integrations, and SEO.

**Framework**: React with Vite. Server-rendered frameworks (Next.js, Remix) are **not** supported. For website design, theming, and aesthetics, use the `ui-website` skill.

## CRITICAL RULES -- Read These First

1. **Power Pages uses `/_api/` endpoints.** All Dataverse Web API calls through Power Pages use the `/_api/{entity_plural_name}` prefix. Do NOT use `/api/data/v9.2/` — that's the direct Dataverse endpoint, not the Power Pages proxy.

2. **Anti-forgery tokens: use `/_layout/tokenhtml` ONLY.** Every POST/PATCH/DELETE request through Power Pages Web API needs a `__RequestVerificationToken` header. Fetch the token from `/_layout/tokenhtml` and parse the value from the HTML `<input>` element. **DO NOT USE** `window.shell.getTokenDeferred()`, `shell.ajaxSafePost()`, or any `window.shell` API — these are DEPRECATED and will be removed. The browser automatically sends the `__RequestVerificationToken` cookie; your code only needs to set the header. See `resources/webapi-core-client.md` for the complete implementation with caching, and `resources/auth-authentication-reference.md` for the `fetchAntiForgeryToken()` function used in login forms.

3. **Table permissions gate all API access.** The Web API returns 403 unless proper table permissions and site settings are configured. Never use `*` for field lists — always specify explicit column names. **Create permissions via Dataverse Web API directly** — `pac pages upload-code-site` strips web role associations and leaves `mspp_entitylogicalname` NULL. See `resources/webapi-permissions-api.md` for the API approach and re-patch after every deploy.

4. **Bearer auth for local development only.** In production, Power Pages uses session cookies. For local dev (`localhost`), use a Vite proxy + Bearer token via Azure AD v1 implicit grant flow. **Do NOT use MSAL.js or ADAL.js** — Power Pages requires v1 issuer format (`/oauth2/authorize`), and MSAL always uses v2 (`/oauth2/v2.0/authorize`) which causes `AADSTS50011` errors. Read `resources/data-connecting-localhost.md`.

5. **React with Vite.** All code sites use React with Vite. Reference: `resources/site-framework-conventions.md`.

6. **Windows: Always use PowerShell .ps1 scripts** for API calls. Bash mangles OData `$` params.

7. **Shared Dataverse patterns.** For OData schema management (tables, columns, relationships, publishing), use the `dataverse-solution-web-api` skill. For OData runtime gotchas (system fields, booleans, lookups), read `../dataverse-solution-web-api/resources/design-gotchas.md`. For prerequisites (PAC CLI, Azure CLI token, WhoAmI), use the `dataverse-prerequisites` skill.

8. **Process tables sequentially.** When integrating Web API for multiple tables, process them one at a time — the first creates the shared `powerPagesApi.ts` client that subsequent tables reuse.

9. **Never create without approval.** Always present plans and get explicit user confirmation before making any Dataverse changes or deploying.

10. **Some Dataverse design decisions are PERMANENT.** Column data types, table logical names, and ownership type cannot be changed after creation. Read `../dataverse-solution-web-api/resources/design-rules.md` before designing tables.

11. **Persist workflow state to disk.** Use the shared `workflow-state` skill (`../workflow-state/SKILL.md`) and keep on-disk state synchronized with `manage_todo_list`.

12. **🔒 Environment changes require MANDATORY CONSENT.** Any action that modifies the Power Platform environment (e.g., unblocking JavaScript attachments, changing site settings, deleting website records) MUST have explicit user approval. This consent step CANNOT be skipped even if the user said "don't stop" or "do everything automatically".

13. **Autonomous mode never overrides safety.** When running in autonomous mode or when the user requests "do everything", all `🔒 MANDATORY CONSENT` markers in resource files MUST still pause for explicit user approval. Only `ℹ️ PROGRESS CHECK` markers may be auto-answered.

14. **Bearer auth requires a Public site.** The `/_api/` endpoint with Bearer tokens only works when the Power Pages site visibility is set to **Public**. Private sites return 302 redirects to the login page, which causes Vite proxy failures (431 errors). Always verify site visibility before attempting local dev.

15. **Site visibility can only be changed in the UI.** There is no PAC CLI command or API to change site visibility. It must be changed manually in the Power Pages admin center (Admin > Site Visibility > Public). Instruct the user to do this manually when needed.

16. **Power Pages Studio sync warning.** After deploying code via `pac pages upload-code-site`, opening the site in Power Pages Studio may trigger a sync that OVERWRITES deployed code with Studio's cached version. Warn users before they open Studio after a deployment.

17. **Harden authentication before go-live.** Read `resources/auth-security-hardening.md` before choosing an auth method or deploying to production. Key actions: disable local auth, override OIDC implicit grant default (`response_type = code`), validate audience/issuer, disable open registration, enforce HTTPS cookies, configure SLO, never enable demo mode. The default Power Pages auth settings are NOT production-safe.

17. **Scripts must use CommonJS.** All `.js` scripts in the `scripts/` directory must use `require()` / `module.exports` syntax (CommonJS), not `import`/`export` (ESM). The `scripts/package.json` file must contain `{"type": "commonjs"}` to ensure Node.js treats scripts as CommonJS regardless of the parent project's module type.

18. **@odata.bind uses relative paths.** Power Pages Web API uses **relative paths** for `@odata.bind`, NOT full URLs:

    ```typescript
    // CORRECT — Power Pages Web API
    body['js_JobPosting@odata.bind'] = `/js_jobpostings(${id})`;

    // WRONG — this is the Dataverse OData format, NOT Power Pages
    body['js_JobPosting@odata.bind'] = `https://org.crm.dynamics.com/api/data/v9.2/js_jobpostings(${id})`;

    // ALSO WRONG — no /_api/ prefix
    body['js_JobPosting@odata.bind'] = `/_api/js_jobpostings(${id})`;
    ```

19. **Never expose multi-step data integrity operations via client-side Web API.** On public-facing sites, any operation where the client reads a value, makes a decision, and writes back (e.g., check available places → create booking → decrement capacity) is vulnerable to race conditions, abuse, and data corruption. Attackers can bypass client validation, replay requests, or exploit timing gaps between read and write. **Always enforce capacity limits, inventory decrements, booking slots, voting tallies, and similar stateful operations server-side** using Server Logic (`/_api/serverlogics/`) or Dataverse Custom API plugins. The server must atomically validate-and-mutate in a single operation — never trust the client to enforce business invariants. See `resources/serverlogic-overview.md` and `../dataverse-solution-web-api/resources/logic-custom-api-plugins.md`.

20. **DateTime handling: never strip time from UTC timestamps.** Dataverse returns full UTC ISO 8601 strings (e.g., `"2026-03-07T16:13:18Z"`). NEVER use `.split('T')[0]` to extract a date-only string — this causes dates to display one day behind in negative-UTC-offset timezones (e.g., US Pacific). Pass the full ISO string through the service/mapping layer and format dates only at the UI layer using a safe `formatDate()` utility. Keep all date fields as `string` in TypeScript interfaces, not `Date`. See `resources/webapi-service-patterns.md` for the safe mapping and display patterns.

21. **DO NOT use `window.shell` APIs.** The Power Pages `window.shell` object (including `shell.getTokenDeferred()`, `shell.ajaxSafePost()`, and `shell.getTokenDeferred().done()`) is **deprecated** and will be removed. The correct pattern for anti-forgery tokens is fetching from `/_layout/tokenhtml`. For login forms, use the same `/_layout/tokenhtml` endpoint. Never reference `window.shell` in generated code. The old Microsoft docs jQuery example showing `shell.getTokenDeferred()` in a `safeAjax` wrapper is outdated — do not use it as a reference.

22. **Deliver real portal artifacts — never just a README.** A Power Pages deliverable is the actual site, not a description of one. Write, in the workspace: the site pages / web templates, the **web-role and table-permission definitions** (authenticated / owner-scoped — never anonymous Global; see Rule 3), the Web API client and service code, and any **server-side logic** the flows need (see Rule 19). Do **not** ship the portal as a lone `README.md` that explains what you *would* build, and do **not** defer the pages, permissions, or server logic to a "Next Steps" list because the response is getting long — keep going across turns until the site is actually built.

23. **Privileged mutations run behind a server-side gate — never as client CRUD.** Submitting a record on a user's behalf, changing a record's status (submit → withdraw → approve/reject/publish), acting on another user's data, or any write the caller must not perform directly is a **privileged operation** — even when it touches a single record. Do **NOT** implement these as client-side Web API Create/Update/Delete, and do **NOT** grant them via **anonymous** or **Global**-scope table permissions on the sensitive table (applications, orders, payments, etc.). Doing so is a security vulnerability: the Web API is directly reachable, so an attacker bypasses your UI and forges or tampers with records. Instead route every privileged mutation through **Power Pages Server Logic** (`/_api/serverlogics/`) or a **Dataverse Custom API plugin**, and inside that server-side handler:
    - **Authenticate** — reject callers with no signed-in identity (`Server.User.contactid` is null ⇒ "You must be signed in"). Operations that create or change a user's own records (submit, withdraw, view "my" records, upload a file) are authenticated-only — never anonymous.
    - **Authorize by ownership** — a user may only act on their **own** records. Compare the target record's owning contact to the current `Server.User.contactid` and reject if they differ (`FORBIDDEN`). Hiding the button in the UI is not authorization.
    - **Validate the transition server-side** — enforce the allowed status transitions on the server (the client must not be able to force Rejected → Approved).

    Table permissions then follow least-privilege: **owned data is Contact/Account-scoped** (via `adx_contactrelationship`), **public catalog data is Global read-only**, and there is **no anonymous-writable table**. See `resources/serverlogic-overview.md`, `resources/auth-authentication-reference.md`, and `../dataverse-solution-web-api/resources/logic-custom-api-plugins.md`.

24. **An SPA / code site is a DISTINCT site type — never pre-activate a standard template for it.** `pac pages upload-code-site` **creates** the code site itself (it lands in **Inactive sites**, `dataModel: Enhanced`); you then **activate/Reactivate** it (in the maker portal, or by reusing its platform-created `websiteRecordId`). Do **NOT** first activate a `DefaultPortalTemplate` (that makes a **Standard** portal that renders its own Liquid home page at `/`) and then upload the SPA onto it — the bundle lands as web files but the template's home page keeps serving, so the site shows the starter portal instead of your app. If you find yourself with a Standard site you meant to make a code site, delete it and re-run `upload-code-site` for a fresh code site. See [Learn: create code sites](https://learn.microsoft.com/power-pages/configure/create-code-sites).

25. **Provisioning completes in TWO stages — poll `packageInstallStatus`, not just `status`.** The management `status` reaches `StateConfigured` / `operationStatus: OperationComplete` **minutes before** the Dataverse content installs. The website record (`powerpagesite` / `mspp_website`), its site languages, and its components **do not exist** until `packageInstallStatus` flips `Installing → Installed` (can take 10–20 min). "0 website rows right after activation" is normal finalizing, **not** a zombie — confirm by polling `packageInstallStatus`. `activate-site.js`'s language-count check fails open (`siteLanguageCount: null`), so poll separately.

26. **Site visibility (private ↔ public) is UI-ONLY — there is no management-API route.** A newly activated site is `siteVisibility: private` (Azure sign-in gate at `/`), so anonymous `/_api` and public browsing don't work until it's switched to **Public** in the Power Pages admin center. Every API attempt (`PATCH`/`POST .../websites/<id>` with `siteVisibility`) returns `404 RouteNotFound`. Surface this as a required manual step; never claim the public flow works while the site is private.

## Skill Workflows

This skill covers 12 workflows. Read the appropriate resource for the user's request:

### Site Lifecycle

| Workflow | Trigger | Resource |
|---|---|---|
| Create a code site | "create site", "scaffold", "new portal" | `resources/site-create.md` |
| Deploy to Power Pages | "deploy", "upload", "publish site" | `resources/site-deploy.md` |
| Activate/provision site | "activate", "provision", "turn on site" | `resources/site-activate.md` |
| Add SEO essentials | "add SEO", "robots.txt", "sitemap", "meta tags" | `resources/site-add-seo.md` |

### Data & Backend

| Workflow | Trigger | Resource |
|---|---|---|
| Set up Dataverse data model | "create tables", "set up data model", "create schema" | `resources/data-setup-datamodel.md` |
| Add sample data | "add sample data", "seed data", "test records" | `resources/data-add-sample-data.md` |
| Connect localhost to Dataverse | "local dev", "proxy to dataverse", "bearer auth local" | `resources/data-connecting-localhost.md` |

### Auth & Permissions

| Workflow | Trigger | Resource |
|---|---|---|
| Set up authentication | "add login", "Entra ID auth", "configure auth" | `resources/auth-setup.md` |
| Create web roles | "create web roles", "add roles" | `resources/auth-create-webroles.md` |

### API Integration

| Workflow | Trigger | Resource |
|---|---|---|
| Integrate Web API | "integrate web api", "connect to dataverse", "add CRUD" | `resources/webapi-integrate.md` |
| Audit permissions | "audit permissions", "check permissions", "validate permissions", "permission audit", "403 error", "review table permissions" | `resources/audit-permissions.md` |

### Server-Side Logic

| Workflow | Trigger | Resource |
|---|---|---|
| Add server logic | "server logic", "server-side code", "backend logic", "elevated privileges", "bypass cache", "transactional", "call external API from server", "Custom API" | `resources/serverlogic-overview.md` |

> **Transactional operations:** Power Pages JS server logic is NOT transactional — each Dataverse call is independent. For atomic multi-record operations (all-or-nothing), use `Server.Connector.Dataverse.InvokeCustomApi()` to call a C# Custom API plugin that runs inside a Dataverse transaction. See `../dataverse-solution-web-api/resources/logic-custom-api-plugins.md`.

## Agent Resources

These documents define autonomous agent behaviors for complex multi-step operations:

| Agent | Purpose | Resource |
|---|---|---|
| Data Model Architect | Analyzes site code and proposes Dataverse data model | `resources/agent-data-model-architect.md` |
| Web API Integration | Creates API client, types, and services for one table | `resources/agent-webapi-integration.md` |
| Web API Permissions | Proposes table permissions and site settings | `resources/agent-webapi-permissions.md` |

## Shared References

| Reference | Purpose | Resource |
|---|---|---|
| Framework conventions | React project paths, router, build output | `resources/site-framework-conventions.md` |
| Web API core client | `powerPagesApi.ts` template with token management | `resources/webapi-core-client.md` |
| Web API permissions (API) | Create permissions via Dataverse API (primary) | `resources/webapi-permissions-api.md` |
| Web API service patterns | Entity types, CRUD service, React hooks | `resources/webapi-service-patterns.md` |
| Authentication reference | Login/logout flow, auth service, React hook | `resources/auth-authentication-reference.md` |
| Auth security hardening | Method selection, hardening checklist, OIDC/SAML config | `resources/auth-security-hardening.md` |
| Authorization reference | Role-based access, React components | `resources/auth-authorization-reference.md` |
| Server logic reference | Server-side JS, Dataverse ops, HttpClient, debugging, deployment | `resources/serverlogic-overview.md` |
| Audit permissions | Permission audit checklist (A–K), cross-table validation, schema checks | `resources/audit-permissions.md` |
| Azure AD app setup | App registration for local dev auth | `resources/auth-azure-ad-app-setup.md` |
| Workflow state persistence (shared) | Shared persistence/resume rules across all skills | `../workflow-state/SKILL.md` |

## Cross-Skill References

| Need | Skill/Resource |
|---|---|
| OData schema creation (tables, columns, relationships) | `../dataverse-solution-web-api/SKILL.md` |
| Website design, theming, and aesthetics | `../ui-website/SKILL.md` |
| OData common patterns (headers, errors, retry) | `../dataverse-solution-web-api/resources/odata-common.md` |
| OData table creation patterns | `../dataverse-solution-web-api/resources/odata-table-creation.md` |
| OData record operations (CRUD) | `../dataverse-solution-web-api/resources/odata-record-operations.md` |
| Data model manifest schema | `../dataverse-solution-web-api/resources/schema-datamodel-manifest.md` |
| Runtime gotchas (system fields, booleans) | `../dataverse-solution-web-api/resources/design-gotchas.md` |
| Permanent design decisions | `../dataverse-solution-web-api/resources/design-rules.md` |
| Auth prerequisites (PAC CLI, Azure CLI) | `../dataverse-prerequisites/SKILL.md` |
| Schema review | `../dataverse-data-review/SKILL.md` |
| Planning | `../team-planning/SKILL.md` |
| UI verification and visual regression checks | `../browser-automation/SKILL.md` |
| C# Custom API plugins (transactional, elevated) | `../dataverse-solution-web-api/resources/logic-custom-api-plugins.md` |

## Scripts

All scripts are in the `scripts/` directory. Scripts use CommonJS (`require`/`module.exports`) — see Rule 17.

> **Note:** Site activation and status checks run through the vetted Node scripts below (the preferred path — see `resources/site-activate.md`). `resources/site-activate.md` also documents an inline-PowerShell fallback for environments without Node.

| Script | Purpose |
|---|---|
| `scripts/package.json` | Module type declaration (`{"type": "commonjs"}`) |
| `scripts/validation-helpers.js` | Shared validation boilerplate and Dataverse API helpers |
| `scripts/check-activation-status.js` | Checks whether a site is already activated/provisioned |
| `scripts/activate-site.js` | Activates site via Power Platform API (legacy — prefer inline PowerShell) |
| `scripts/generate-subdomain.js` | Random subdomain suggestion generator |
| `scripts/validate-site.js` | Validates generated site structure |
| `scripts/validate-seo.js` | Validates SEO assets |
| `scripts/validate-activation.js` | Validates site activation |
| `scripts/validate-webroles.js` | Validates web role YAML files |
| `scripts/validate-webapi-integration.js` | Validates Web API integration code |
| `scripts/validate-auth.js` | Validates auth service and components |

## Assets

The React template is in `assets/react/`. It contains `__PLACEHOLDER__` tokens that get replaced during site scaffolding. See `resources/site-create.md` for the full scaffolding workflow.

## Typical Workflow Order

1. **Plan** → `team-planning` skill (identify server-side logic needs: elevated privileges, transactions, cross-app reuse)
2. **Create site** → `resources/site-create.md`
3. **Deploy** → `resources/site-deploy.md`
4. **Set up data model** → `resources/data-setup-datamodel.md`
5. **Add sample data** → `resources/data-add-sample-data.md`
6. **Integrate Web API** → `resources/webapi-integrate.md`
7. **Add server logic** → `resources/serverlogic-overview.md` (JS for orchestration; C# Custom API plugins for transactions/elevated privileges — see `../dataverse-solution-web-api/resources/logic-custom-api-plugins.md`)
8. **Create web roles** → `resources/auth-create-webroles.md`
9. **Set up auth** → `resources/auth-setup.md`
10. **Add SEO** → `resources/site-add-seo.md`
11. **Audit permissions** → `resources/audit-permissions.md` (mandatory before go-live — queries Dataverse to verify permissions are correct)
12. **Activate** → `resources/site-activate.md`
