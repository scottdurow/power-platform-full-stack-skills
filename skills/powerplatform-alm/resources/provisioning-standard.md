# The Provisioning Standard

One shared model for **standing up infrastructure** across every Power Platform
skill — environments, environment settings, connections, Dataverse MCP-client
registrations, and Power Pages sites. The code and content that *run on* that
infrastructure (solutions, plugins, Code Apps, generative pages, PCF controls)
are **built, packaged, and deployed** in separate phases — this standard governs
**provisioning** only (§1.1).

Before this standard each skill invented its own words ("activate" a site,
"push" a code app, "upload" a genpage, "import" a solution, "create" an
environment, "enable" a setting), its own config file, and its own — usually
missing — verification. That fragmentation is exactly where real deployments
break: the failures in a full-stack build are almost never the *code*, they are
the **provisioning** (a feature toggle nobody flipped, an unsigned plugin, a
half-provisioned "zombie" site). Provisioning is *deterministic and scriptable*,
so it should be standardized, verified, and tested like Infrastructure as Code.

> **Scope.** This standard governs how skills *describe and perform*
> provisioning. It does **not** replace the native tools (`pac`, the Power
> Platform API, the Dataverse Web API) — it wraps them in one consistent
> contract so knowledge transfers between skills and so provisioning can be
> graded and mapped to IaC.

The shape borrows from **Bicep**, simplified: one declarative file lists the
resources you want; order in the file *is* the dependency order; each resource is
applied and then verified. An agent — or a small per-skill script — performs the
steps against the native tools; there is no shared engine to install.

---

## 1. The mental model (maps to Infrastructure as Code)

Everything you stand up is a **resource**. A resource declares its **params**
(desired state) inline; **provisioning** brings it into existence (reconciles
desired → actual) and **verifies** it, walking the resources in order. The
declarative list is the **manifest**; the recorded results are **state**.

| This standard | Meaning | IaC analog (Bicep / Terraform) |
|---|---|---|
| **resource** | one thing you stand up (a site, a solution, a setting) | a resource block |
| **params** (inline in the manifest) | desired-state inputs for one resource | resource arguments |
| **manifest** (`provision.manifest.yaml`) | the ordered list of resources | the template / configuration |
| **state** (`provision.state.yaml`) | recorded outputs (IDs, URLs) after apply | the state file |
| **provision** | umbrella verb: make it exist *and be healthy* | `apply` |
| **plan** | show what would change; detect already-provisioned | `plan` |
| **apply** | perform the create/update (wraps the native command) | `apply` |
| **verify** | confirm the resource is actually healthy | health check / test |
| **deprovision** (teardown) | remove the resource | `destroy` |
| **out-of-band step** | a manual step that has no script/API path | a documented manual console step |

The native commands are the **implementation of `apply`** — e.g. the Power
Platform websites API applies a `powerpages-site`, and creating a connection
applies a `connection`. We standardize the wrapper and the words, never the tool.

**Dependencies are implied by order.** There is no `dependsOn` graph. Put the
environment before the connection and the Power Pages site that live in it. Apply
runs top-to-bottom and deprovision runs bottom-to-top. This is the one
simplification we take over Bicep: order is the graph.

### 1.1 Four phases: provision · build · package · deploy

A full-stack delivery moves through **four distinct phases**. Naming them is the
whole game — most scope confusion comes from collapsing them. **This standard owns
exactly one: provision.** The other three are named here only so it is unambiguous
what provisioning is *not*.

| Phase | Turns… | Analog (azd / Bicep) | Re-run it when… | This standard |
|---|---|---|---|---|
| **provision** | desired state → **infrastructure that exists & is healthy** | `azd provision` / `bicep apply` | your *infrastructure* changes | **owns it** (the manifest, §4) |
| **build** | source → a compiled/bundled **artifact** | `azd package` (compile) | your *code* changes | out of scope (upstream) |
| **package** | components + artifacts → a **solution `.zip`** | `pac solution pack` | your components change | out of scope (downstream) |
| **deploy** | code/content → **placed onto provisioned infra** | `azd deploy` | your *code* changes | out of scope (downstream) |

- **Provision** stands up the **infrastructure**: the environment, its settings,
  connections, MCP-client registrations, the Power Pages site. Idempotent,
  reconcilable, drift-detectable. The unit is a **resource** (§3). This — and only
  this — is what the manifest describes.
- **Build** compiles a plugin `.dll` (and strong-name-signs it), runs `npm run
  build` for a PCF/Code-App bundle, or compiles Power Pages server-logic
  JavaScript. It needs no environment and produces an *input* to package/deploy.
  **Provisioning never compiles.**
- **Package** collects components + built artifacts into a solution `.zip`
  (`pac solution pack`) — the promotable unit that carries the data model,
  plugins, web resources, and so on.
- **Deploy** places code/content onto already-provisioned infra. It has **two
  forms**, and which you use is just whether a `package` step ran:
  - **import** a package/solution — `pac solution import` — the versioned,
    promotable path (dev → test → prod);
  - **push** an artifact directly — `pac code push` / `pac plugin push` /
    `pac pcf push` / `pac pages upload` — the fast dev-loop path, no solution.

> **Why only provision is standardized here (the deliberate asymmetry).**
> Provisioning is a *dependency graph* — many resources, with ordering, settings,
> drift, and health, that must be **planned together** — so it earns a shared
> schema, exactly like Bicep resources (§4). Build, package, and deploy
> are **not** a graph: each is a single self-contained native command owned by the
> *one skill that owns the artifact* — the plugin skill runs `pac plugin push`,
> the solution/ALM skill runs `pac solution pack` → `pac solution import`, the
> pages skill runs `pac pages upload`. So their standardization is **local to each
> skill**: there is deliberately **no shared deploy (or build/package) manifest,
> schema, or artifact**. Standardizing them would add ceremony without the
> cross-resource planning value that justifies the provisioning manifest.

**The litmus test that separates provision from the rest:** *if you change one
line of code and nothing else, what must you re-run?* → **build** then **deploy**
(never provision). *If you add a table, flip a setting, or add a connection?* → a
table is **packaged + deployed** (it rides in the solution); a setting or
connection is **provisioned**. Provision tracks what your **infrastructure** looks
like; build/package/deploy track what **code and content** currently run on it.

> **Consequence — the data model is deployed, not provisioned.** Tables, columns,
> relationships, forms, views, and most flows travel *inside a solution*, so they
> are **packaged and deployed** (imported), exactly like a database schema shipped
> by a migration. The environment that hosts them is provisioned; the schema on it
> is deployed. This is deliberate and keeps the manifest purely about
> infrastructure.

**Two orthogonal axes — never confuse them.** *Phase* (provision / build /
package / deploy) is **what** you are doing. *Mechanism* (script / API /
out-of-band, §2) is **how** you do it and **with what credentials**. They are
independent: a provision step can be a script, an API call, or a manual click.
Whether something needs a service principal, an OAuth consent, or a human toggle
says nothing about which phase it is — it only picks the mechanism (see the
adjudication in §3.1).

---

## 2. Lifecycle verbs (use these words everywhere)

Every skill's provisioning documentation uses the same verbs:

- **provision** — the umbrella. "Provision the portal" = apply it *and* verify
  it is healthy. Prefer this in prose.
- **plan** — a dry run: what would be created/changed, and is it already
  provisioned? (Idempotency check.)
- **apply** — actually create or update the resource (this is where the native
  `pac`/API command runs).
- **verify** — the mandatory post-apply health check (see §5.2).
- **deprovision** — remove the resource (teardown / `destroy`).

These five are the **provisioning** verbs — the only lifecycle this standard
defines (§5). The downstream phases have their own verbs — **build**,
**package**, and **deploy** (whose two forms are **import** and **push**, §1.1) —
which **each skill documents and runs with its own native command** (`pac plugin
push`, `pac solution import`, `pac pages upload`, …). There is **no shared deploy
manifest and no shared deploy schema**: deploy standardization is intentionally
*local to each skill* (§1.1). Only provisioning is standardized centrally here.

Retire skill-specific synonyms in prose ("activate") *except* when naming the
concrete native command being run (say: "**apply** the site by calling the
websites API", not "activate the site"). The words "push"/"upload"/"import" name
the **deploy** phase (§1.1), not provisioning — use them only for that exact
downstream call.

**Preference order — always.** For every provisioning step, choose the most
deterministic mechanism available, in this order:

1. **Script / CLI** (`pac …`, a provisioning script) — fully deterministic.
2. **API call** (Power Platform API, Dataverse Web API) — deterministic.
3. **Out-of-band manual step** (§6) — the **last resort**, only when no script
   or API path exists with stock credentials. Must always carry a `verify`.

---

## 3. Canonical resource types

Use these `type` identifiers verbatim (in the manifest, the state, and the
graders). For *why* a thing qualifies as a resource — and what deliberately does
**not** (Power Pages server-side logic, cloud flows) — see the qualification test
in §3.1.

| `type` | Stands up | Applied by (native) |
|---|---|---|
| `environment` | a Dataverse environment | `pac admin create` |
| `environment-setting` | an env feature toggle (e.g. Code Apps, Managed Env, Dataverse Search) | `pac env update-settings` / `pac admin set-governance-config` / Power Platform API / **out-of-band** |
| `mcp-client` | a Dataverse MCP allow-list client | Dataverse Web API PATCH `allowedmcpclient` |
| `connection` | a connector connection — the identity a flow/app runs as | `pac connection create` / BAP connections API / **out-of-band** (consent) |
| `powerpages-site` | a Power Pages site | Power Platform websites API |

These five are **infrastructure**: each has an independent identity and lifecycle
and *hosts or enables* code without being code. Everything else in a full-stack
solution — the `solution` package (and the tables, plugins, and web resources
inside it), a Code App, a PCF control, a generative page — is **built, packaged,
and deployed** onto this infrastructure, never provisioned (§3.1, §3.2).

### 3.1 What qualifies as a resource — the qualification test

A **resource** is a piece of **infrastructure** that provisioning stands up and
keeps healthy — something with an **independent identity and lifecycle** that
*hosts or enables* code without being code. Everything that is *code or content
running on* that infrastructure is out of scope here; it is built, packaged, and
deployed (§1.1). Use this test to decide.

**The one-line test.** *Does this thing run code/content, or is it the code/content
that runs?* Infrastructure (an environment, a setting, a connection, a site) is
**provisioned**. Code and content (a solution and everything in it, a plugin, a
Code App, a PCF control, a genpage) is **deployed**.

A resource answers **yes** to all four:

1. **Independent identity & lifecycle** — a stable id/URL on the target with its
   own create → exist → destroy lifecycle that outlives any single deploy. *(An
   environment, a site, a connection: yes. A table or web page: no — it lives and
   dies with the solution that carries it.)*
2. **Declarative, reconcilable desired state** — you can state its target and
   reconcile it idempotently (query-before-act). *(An environment setting: yes. A
   plugin's C# logic: no — that is source you compile and deploy.)*
3. **Stood up by a management/provisioning plane, never compiled or packaged** —
   brought into being through BAP/PPAC, the Dataverse Web API, or the websites
   API. **Provisioning places and wires infrastructure; it never compiles source
   or imports a solution.**
4. **Has a real health check** — a post-apply health signal distinct from "the
   call returned 200" (§5.2). *(A Power Pages site: ≥ 1 site language. A view
   inside a solution: no independent health.)*

**Adjudicating two tempting criteria (be precise here).** Two rules of thumb come
up constantly, and both are traps.

- ❌ **"It needs a local build + a push ⟹ it is a resource."** *Wrong — the
  opposite.* If a thing must be compiled and pushed (a plugin `.dll`, a Code App
  bundle, a PCF control), that is the signature of a **deploy artifact**, not a
  provision resource: it belongs to the **build → package → deploy** pipeline
  (§1.1). Provisioning stands up the environment it lands on; it never builds or
  pushes the artifact itself.
- ❌ **"It needs a service principal / OAuth consent / a manual step ⟹ it is a
  resource."** *Wrong — an **axis error** (§1.1): it judges resource-ness by
  **mechanism** when resource-ness is about **identity + lifecycle**.* Two killer
  counterexamples, both **settings, not resources**: the **Code Apps feature
  toggle** (`powerApps_AllowCodeApps`) is now **API-scripted** (§2 step 2, via the
  [`power-platform-api`](../../power-platform-api/SKILL.md) skill), while the **MCP
  governance switch** has no pac/API surface and stays **out-of-band** (§6) — yet
  *neither* is its own resource; both are just an `environment-setting`. The
  mechanism (scripted vs manual) says nothing about resource-ness. Conversely a
  **connection** *is* a resource, but **not because it needs OAuth** — it is a
  resource because it has an independent identity and lifecycle; if it could be
  created silently it would *still* be one. Decide provision-vs-deploy on
  identity + lifecycle **first**, then pick script / API / out-of-band (§2) as a
  **separate** question.

### 3.2 What is *not* a resource (and where it goes instead)

Everything that is code or content is **deployed onto** the provisioned
infrastructure, never provisioned. Each row rides in the build → package → deploy
pipeline (§1.1), not in the manifest:

| Category | Examples | Phase & how it gets there |
|---|---|---|
| **The solution & its content** | the `solution` package; tables, columns, relationships, forms, views, model-driven apps, web templates, **most cloud flows** | **package + deploy** — `pac solution pack` then `pac solution import` reconciles it onto the provisioned environment |
| **Built artifacts** (source → binary) | plugin/Custom API `.dll`, PCF bundle, Code App bundle, generative page | **build → deploy** — compiled (compile / strong-name sign / `npm run build`), then packaged into the solution **or** pushed (`pac plugin push` / `pac pcf push` / `pac code push`) |
| **Configuration & binding** | environment-variable values, connection-reference → connection bindings, deployment settings | **deploy config** — applied *with* the import they configure (the solution's deployment-settings file, a site setting), not standalone |

This is why the graders reject a bare `solution`, `plugin-registration`,
`code-app`, `flow`, or `webhook` `type` in the manifest: those are deploy
artifacts. The manifest carries the five infrastructure types (§3) and nothing
else.

**Worked case — Power Pages "server-side logic".** The phrase covers two very
different things; both stay with the site, neither is its own resource.

- **Site content people loosely call "logic"** — Liquid, web templates, site
  settings, content snippets, table & column permissions, web roles, Web API
  config. This is **Dataverse-backed content of the site**: it uploads with `pac
  pages upload` (or travels in the solution) and its health *is* the site's health
  check (§5.2). It is **deployed content** of the provisioned `powerpages-site`.
- **[Power Pages server logic](https://learn.microsoft.com/en-us/power-pages/configure/server-logic-overview)
  proper** — the named feature — is **native JavaScript (ECMAScript 2023)**
  authored in VS Code with **compile-time validation**, stored in Dataverse, and
  invoked at `https://<site>/_api/serverlogics/<name>`. Because it is *compiled*
  it has a **build** phase, and because it is *pushed* to the site it has a
  **deploy** phase — a **build + deploy artifact of the `powerpages-site`**,
  re-deployed with the site's content (`pac pages upload`) whenever the JS
  changes, **without re-provisioning the site**. It is bounded by the site's
  `ServerLogic/Enabled`, `ServerLogic/AllowedDomains`, and
  `ServerLogic/TimeoutInSeconds` (≤ 240) settings. It is **not its own resource**:
  no independent identity, lifecycle, or health separate from the site's.

**Worked case — wiring a cloud flow to a Power Pages site.** This splits across
planes, which is exactly why it feels ambiguous — apply the test to each piece:

| Piece | Provisioned? | Where it goes |
|---|---|---|
| the **cloud-flow definition** | no — deployed content | ships inside the `solution`; `pac solution import` deploys it |
| the **connection** it runs as (Dataverse, Office 365, …) | **yes** — a provisioned resource (independent identity + lifecycle, usually a consent step) | a `connection` resource (frequently **out-of-band**, §6) |
| the **connection-reference → connection binding** | no — deploy config | the solution's deployment-settings file at import (`pac solution import --settings-file`) |
| the **site → flow permission** (which flows the site may invoke) | no — site config | `powerpages-site` params/config, deployed with the site |

So the whole spread maps onto just **two** provisioned resources —
`powerpages-site` and `connection` — plus the deployed `solution`. The connection
is the textbook provisioned resource *and* a textbook out-of-band one: an
independent, consent-gated lifecycle. (The official
[Terraform provider](https://github.com/microsoft/terraform-provider-power-platform)
models it the same way, as `powerplatform_connection`.)

### 3.3 The provision/deploy line is (almost) intrinsic

Because provisioning is now **infrastructure only**, the cut is rarely a judgement
call: if a thing is compiled or ships inside a solution, it is **deployed**; if it
is an environment, a setting, a connection, an MCP-client, or a site, it is
**provisioned**. The one genuinely dual-natured thing the test surfaces is the
**connection** — always a provisioned resource, even though its *binding* into a
solution is deploy-time configuration. When in doubt, ask the one-line test (§3.1):
*does it run code, or is it the code that runs?*

---

## 4. The two files (YAML, IaC-shaped)

Provisioning is described by exactly **two** authored/generated files. Both are
YAML. There is no separate per-resource params file any more — params live
inline in the manifest, the way a Bicep resource carries its own arguments.

### 4.1 Manifest — `provision.manifest.yaml` (the desired-state list)

The ordered list of every resource a project stands up, each with its params
**inline**. This is the "Infrastructure as Code description" of the whole
solution. Order is the dependency graph — no `dependsOn`.

```yaml
schema: provision-manifest/v1
name: jobsite
# Infrastructure only. The JobSite solution and the Code App that run on this
# environment are built, packaged, and deployed separately (§1.1) — not here.
resources:
  - id: env
    type: environment
    params:
      displayName: JobSite
      region: unitedstates
  - id: codeapps-on
    type: environment-setting
    params:
      setting: powerApps_AllowCodeApps
      value: true
  - id: dataverse
    type: connection
    params:
      connector: shared_commondataserviceforapps
      displayName: JobSite Dataverse
  - id: portal
    type: powerpages-site
    params:
      siteName: JobSite
      subdomain: jobsite
      templateName: DefaultPortalTemplate
      selectedBaseLanguage: 1033
    verify:
      minSiteLanguages: 1
```

Rules:

- Every resource needs a unique `id`, a canonical `type` (§3), and a `params`
  mapping (inline desired state).
- `params` holds only resource-type-specific desired state — **never secrets**
  (reference a secret via env var / Key Vault), **never** environment IDs baked
  in (those come from `state`, resolved at apply time).
- `verify` (optional) overrides or augments the default health check
  (e.g. `minSiteLanguages: 1`).
- **Order is the dependency graph.** Resources are applied top-to-bottom and
  deprovisioned bottom-to-top; there is no `dependsOn`.

### 4.2 State — `provision.state.yaml` (recorded outputs)

Written/updated as each resource is applied — after **every**
resource, so an interrupted run leaves a truthful partial state to resume from.
It records the outputs (IDs, URLs) needed by later resources and by
**deprovision**. It generalizes `realrun-config.json` (the real-environment run's teardown
handshake).

```yaml
schema: provision-state/v1
name: jobsite
resources:
  env:
    type: environment
    status: Succeeded
    outputs:
      environmentId: b5fd31e3-c6be-e2bd-bb35-3ed25c733104
      environmentUrl: https://org1a20d015.crm.dynamics.com/
  dataverse:
    type: connection
    status: Succeeded
    outputs:
      connectionId: 3f2b8c10-9d4e-4a71-b6c2-7e5a1d0f9c88
  portal:
    type: powerpages-site
    status: Succeeded
    outputs:
      siteUrl: https://jobsite.powerappsportals.com
      websiteRecordId: 1af3b3f2-817d-f111-ab0e-000d3a5b6c1b
```

Rules:

- **State is the single source of truth for teardown.** Deprovision reads it and
  walks the resources in reverse — if it is missing or wrong, cleanup cannot
  happen safely.
- **Environment identity is not special.** It is just the `outputs` of the
  `environment` resource (e.g. `resources.env.outputs.environmentUrl`); there is
  no separate top-level `environment` block.
- State carries **outputs and identities only** — never secrets.

---

## 5. Applying the manifest (provision · verify · deprovision)

Provisioning walks the manifest **in order**, applying each resource and then
**verifying** it before moving on. There is no engine to install: an agent — or a
small per-skill script wrapping the native `pac`/API calls — performs the steps.
The convention is what matters, not any one implementation.

- **apply** (default) — walk top-to-bottom. Apply each resource idempotently
  (query-before-act), verify it, and record the result to `provision.state.yaml`.
  **Stop at the first resource that is not `Succeeded`/`AlreadyProvisioned`** —
  order implies dependency, so nothing downstream can safely proceed.
- **plan** — walk in order, never mutate; report the intended action per resource
  (and whether it is already provisioned).
- **verify** — walk in order, **never stop**: re-run every resource's health
  check to audit the whole solution.
- **deprovision** — walk in **reverse** order (state is the source of truth for
  teardown), best-effort, never stop.

Each resource must be **idempotent** (query-before-act) and always **verified**
before it is recorded `Succeeded`. Whatever performs the run records outputs to
state after **every** resource, so an interrupted run leaves a truthful partial
state to resume from.

> **Prior art (why the model is shaped this way).** This mirrors how
> infrastructure-as-code models Power Platform. The official
> [Terraform power-platform provider](https://github.com/microsoft/terraform-provider-power-platform)
> is the same idea: one typed resource per concept (`powerplatform_environment`,
> `_environment_settings`, `_solution`), a desired-state file, and a
> Create/Read/Update/Delete lifecycle — which maps onto our **apply**
> (create+update), **verify** (read), and **deprovision** (destroy). Two lessons
> we borrowed: **type is the key** (that provider deprecated its generic
> `powerplatform_rest` resource in favour of purpose-built, typed ones — so we
> key every resource on `type`), and **verify against an explicit contract** (its
> REST operations assert an `expected_http_status` rather than trusting any 2xx —
> the same instinct behind our mandatory verify, §5.2).

### 5.1 Status vocabulary

Every applied resource records exactly one status. These five values appear in
`provision.state.yaml` and are what the graders check:

| `status` | Meaning |
|---|---|
| `Succeeded` | applied and verified healthy |
| `AlreadyProvisioned` | existed and healthy; no change made (idempotent no-op) |
| `ManualStepRequired` | cannot proceed without an out-of-band step (`manualSteps` recorded, §6) |
| `IncompleteProvisioning` | applied but verification found it unhealthy (e.g. the "zombie" site) |
| `Failed` | the apply itself failed (error recorded) |

`ManualStepRequired` and `IncompleteProvisioning` are distinct on purpose: the
first means *a human must do something* (provisioning stops until they do); the
second means *the resource is half-built and must be repaired or
deprovisioned+reapplied*. `Succeeded` and `AlreadyProvisioned` are the two healthy
outcomes; the other three all halt an `apply` walk.

### 5.2 Verify is mandatory — and "operation complete" is not proof

The management plane reporting success is **not** proof a resource is healthy.
The canonical lesson: a Power Pages site can report `OperationComplete` while
its Dataverse content never populated (0 site languages) — a "zombie" that
crashes the maker "list active sites" view. Every resource therefore ends with a
resource-appropriate health check and is only recorded `Succeeded` when it passes:

| `type` | Verify (health check) |
|---|---|
| `environment` | `WhoAmI` returns 200 for a token on the new org URL |
| `environment-setting` | query the setting back / probe the gated operation (e.g. `pac code list` succeeds, no 403) |
| `mcp-client` | the `allowedmcpclient` row is present and enabled |
| `connection` | the connection reports `Status = Connected` |
| `powerpages-site` | the site has **≥ 1 site language** (anti-zombie) and a populated partial URL |

Verification **fails open** only for *determination* failures (no token, query
error → treat as "not checked", do not downgrade). A *definitive* unhealthy
result (a real count of 0) records the status as `IncompleteProvisioning`.

---

## 6. Out-of-band (manual) steps — the last resort

Some settings genuinely have no script or API path with stock credentials — the
**MCP master/preview governance switch** (and the Dataverse-intelligence switch)
are the canonical example: there is no `pac` command and no API endpoint that sets
them, so only a human in the admin portal can. When — and only when — steps 1–2 of
the preference order (§2) are impossible, document an **out-of-band step**.

> **Contrast the Code Apps toggle**, which *used* to live here: `powerApps_AllowCodeApps`
> **does** have a Power Platform API path, so it is **script → API** (§2 step 2, via the
> [`power-platform-api`](../../power-platform-api/SKILL.md) skill), **not** out-of-band. A
> setting is out-of-band only when *no* programmatic surface exists — not merely because it
> needs a purpose-provisioned token.

Mark it in prose with the marker **`🔒 OUT-OF-BAND STEP`**, and describe it with
this descriptor (recorded in state under the resource's `manualSteps`):

```json
{
  "id": "mcp-governance-switch",
  "type": "environment-setting",
  "surface": "ppac",
  "why": "The MCP master/preview governance switch has no pac command and no API endpoint — it can only be toggled by a human in the admin portal (admin-portal-settings.md §D).",
  "steps": [
    "Open PPAC → Manage → Environments → <env> → Settings",
    "Open the MCP (preview) governance switch (admin-portal-settings.md §D)",
    "Toggle it On",
    "Save"
  ],
  "browserAutomation": "browser-automation",
  "verify": "The switch reads On in the admin portal (no programmatic probe exists)",
  "blocking": true
}
```

| Field | Meaning |
|---|---|
| `surface` | where the human acts, spelled as the host it maps to: `ppac` \| `make.powerapps` \| `make.powerpages` \| `entra` \| `m365-admin` |
| `why` | *why* it cannot be scripted/API'd — forces authors to justify the last resort |
| `steps` | ordered, click-level instructions |
| `browserAutomation` | (optional) the skill that can drive it in a headless run |
| `verify` | how to confirm it was done — **required on every out-of-band step** |
| `blocking` | `true` if provisioning cannot continue until it is done |

Rules:

- An out-of-band step is a **documented failure of automation** — always state
  the `why`, and re-check periodically whether a script/API path has appeared.
- `blocking` out-of-band steps are recorded as `ManualStepRequired`; provisioning
  **stops** rather than silently skipping the dependent resource.

---

## 7. Adopting the standard in a skill (checklist)

When a skill provisions anything:

- [ ] Speak the **lifecycle verbs** (§2) in prose; name native commands as the
      implementation of `apply`.
- [ ] Declare each resource **inline** in the project's `provision.manifest.yaml`
      with a canonical `type` and its `params`, in **dependency order** (§4.1).
- [ ] Make every provisioning step **idempotent** (query-before-act) and record
      one of the five statuses (§5.1).
- [ ] End with a **verify** step (§5.2); never report success on
      `OperationComplete` alone.
- [ ] Record outputs to `provision.state.yaml` (§4.2) so **deprovision** works.
- [ ] Document any manual step as an **`🔒 OUT-OF-BAND STEP`** with a `why` and
      a `verify` (§6) — and only after proving no script/API path exists.

---

## 8. Test coverage (provisioning is deterministic — so test it)

Provisioning is scriptable, which means it is *gradable*. The evals harness
enforces this standard deterministically:

- **Static graders** (`evals/graders/lib/provisioning.js`, run offline) validate
  the shape of `provision.manifest.yaml` (inline params, canonical `type`, unique
  ids) and `provision.state.yaml` (recorded outputs, statuses, manual steps), and
  encode the hard-won lessons (Power Pages: never pre-create the website record;
  verify ≥ 1 site language). See `evals/graders/check.js` rule ids prefixed
  `provision-`.
- **A live provisioning eval** (`evals/scenarios/provision-e2e/`) actually
  provisions against a real environment (it deliberately does **not** carry the
  no-deploy `tool_constraint` the app-build scenarios use), then verifies each
  resource and deprovisions.

---

## Sources

- This repo — the provisioning schemas:
  [`schemas/provision-manifest.schema.json`](./schemas/provision-manifest.schema.json),
  [`schemas/provision-state.schema.json`](./schemas/provision-state.schema.json),
  [`schemas/out-of-band-step.schema.json`](./schemas/out-of-band-step.schema.json).
- This repo — the Power Pages anti-zombie contract:
  [`../../power-pages/resources/site-activate.md`](../../power-pages/resources/site-activate.md)
  and `skills/power-pages/scripts/activate-site.js`.
- This repo — environment day-0 runbook:
  [`new-dev-environment-setup.md`](new-dev-environment-setup.md); Power Platform
  API auth + settings (e.g. enabling Code Apps):
  [`../../power-platform-api/SKILL.md`](../../power-platform-api/SKILL.md).
- Microsoft Learn —
  [Power Platform ALM basics](https://learn.microsoft.com/power-platform/alm/basics-alm),
  [Environment Management Settings API](https://learn.microsoft.com/power-platform/admin/programmability-tutorial-environmentmanagement-settings),
  [pac reference](https://learn.microsoft.com/power-platform/developer/cli/reference/).
