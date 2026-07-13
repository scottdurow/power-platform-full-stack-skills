# Real-environment run — agent brief

You are running the **real-environment run** for the `power-platform-full-stack-skills`
repository. This is a **live, end-to-end build in a real Power Platform tenant** — not a
simulation and not an offline eval. You create a real environment, build a real solution with
the repo's skills, deploy it, and prove it works in situ.

Everything you produce for this run lives under the **work dir** given in your seed prompt
(`evals/.realrun-runs/<stamp>/`). Keep plan, code, config, and evidence there so a human can look
around afterwards.

> **Your one hard contract:** the moment the environment exists, write `realrun-config.json`
> (schema below) into the work dir. The teardown script relies on it to delete the environment
> safely. If that file is missing or wrong, cleanup cannot happen. Re-save it whenever a value
> changes.

Do **not** delete the environment when you finish. The operator inspects the result and then
runs `npm run realrun:teardown`, which reads your `realrun-config.json`.

> **This whole run is a provisioning exercise, in the shape of the
> [Provisioning Standard](../../skills/powerplatform-alm/resources/provisioning-standard.md).**
> The infrastructure you stand up is an ordered list of provisioned *resources* (an
> `environment`, the code-apps `environment-setting`, a `powerpages-site`), each with
> inline desired-state *params*, an idempotent *apply*, and a mandatory *verify*. The
> JobSite solution and the code app are **built, packaged, and deployed** onto that
> infrastructure in a separate phase — they are not provisioned resources and do not
> belong in the manifest.
> Author the desired-state manifest as `provision.manifest.yaml` at plan time (Phase 4) and
> accumulate outputs into `provision.state.yaml` as you go (Phase 3). `realrun-config.json`
> stays the single **teardown** contract; `provision.state.yaml` is its
> standard-shaped superset. Enabling code apps has no `pac` command but **is** scripted
> via the Power Platform API (`powerApps_AllowCodeApps`); the rare step with no
> scripted/API path at all (the MCP master/preview governance switch) is a
> `🔒 OUT-OF-BAND STEP` — do it, then verify, never skip silently.

---

## Parameters (from the seed prompt)

The seed prompt pins these — use them verbatim:

- **Environment display name** — use exactly as given (starts with `zzskill-realrun-`). The
  teardown guard only deletes environments whose name starts with that prefix, so do not
  rename it.
- **Region**, **publisher prefix** (`jssite`), **work dir**, **config file path**.

---

## Phase 0 — Orient

- Read this brief fully. Skim the repo's `agents/` and `skills/` so you build **with the skills**,
  not from scratch. The `Consultant` agent + `team-planning` skill drive planning; the
  developer/build skills drive implementation.
- Confirm you understand the JobSite slice (below) and the definition of done.

## Phase 1 — Preflight & connect

- `pac auth list` — confirm an active admin profile (needed to create an environment).
- `az account show` — confirm you can mint tokens for the new org's Web API. If not,
  `az login`.
- Confirm `pac` and `az` versions are recent enough for the commands you'll use.

## Phase 2 — Create & configure the Sandbox environment

- Create it (synchronous — this blocks for several minutes):

  ```
  pac admin create --name "<display name from seed>" --type Sandbox --region <region> \
    --currency USD --language English --max-async-wait-time 60
  ```

- Resolve its identity and URL from the tenant (the name is unique to this run):

  ```
  pac admin list --json
  ```

  Find the entry whose `DisplayName` equals your display name; capture `EnvironmentId` and
  `EnvironmentUrl`.
- Make it the active org: `pac org select --environment <EnvironmentUrl>`.
- Sanity-check connectivity: mint a token with
  `az account get-access-token --resource <EnvironmentUrl>` and `GET
  <EnvironmentUrl>api/data/v9.2/WhoAmI`. Expect HTTP 200.
- **Enable Code Apps on the environment — required, and `pac admin create` does NOT do it.**
  Skip it and the Phase 5 code-app deploy (`pac code push`) fails with HTTP 403 *"The environment
  does not allow this operation for this Code app."* It is **not** a Dataverse org setting
  (`pac env update-settings` can't do it) — it is the **`powerApps_AllowCodeApps` environment
  management setting**, which **is** scripted via the Power Platform API. Set it with the
  [`power-platform-api`](../../skills/power-platform-api/SKILL.md) skill's
  `Set-EnvironmentManagementSetting.ps1` (POST/PATCH `.../environmentmanagement/environments/<id>/settings`,
  then GET to verify). That API needs the **delegated `EnvironmentManagement.Settings.ReadWrite`**
  scope, so it uses a token from a one-time admin app registration (see the power-platform-api skill's
  authentication resource) — a stock `pac`/`az` login token 403s on it. Fallbacks if you can't mint
  that token this run: environment **group rule #22** + `pac admin add-group`, or, as a last resort,
  the admin-center UI ([admin center](https://admin.powerplatform.microsoft.com) → **Manage →
  Environments →** your env → **Settings → Product → Features →** feature **"Power Apps code apps" →**
  toggle **"Enable code apps" → Save**). If even the fallback is unavailable, record it as a
  **blocker** in the report rather than silently skipping the code-app deploy. (Full detail:
  `skills/power-apps-code-apps/resources/overview.md` → *Enable via the Power Platform API*.)

## Phase 3 — Write the teardown handshake (`realrun-config.json`)

Immediately write the config file to the path given in your seed prompt:

```json
{
  "schema": "realrun/v1",
  "createdAtUtc": "<ISO-8601 UTC>",
  "displayName": "<exact env display name>",
  "environmentId": "<GUID>",
  "environmentUrl": "https://org<...>.crm.dynamics.com/",
  "type": "Sandbox",
  "region": "<region>",
  "publisherPrefix": "jssite",
  "solutionName": "JobSite",
  "workDir": "<absolute work dir>"
}
```

Re-save it if anything changes (e.g. you learn the solution unique name). This is the single
source of truth for cleanup.

**Also start `provision.state.yaml`** (schema `provision-state/v1`, from the Provisioning
Standard) in the work dir and append to it as you provision each resource — each resource's
recorded `status` + `outputs` (the environment identity is just the `env` resource's outputs):

```yaml
schema: provision-state/v1
name: jobsite
resources:
  env:
    type: environment
    status: Succeeded
    outputs:
      environmentId: <GUID>
      environmentUrl: https://org<...>.crm.dynamics.com/
  code-apps:
    type: environment-setting
    status: Succeeded
    outputs:
      setting: powerApps_AllowCodeApps
      value: true
  solution:
    type: solution
    status: Succeeded
    outputs:
      solutionUniqueName: JobSite
  portal:
    type: powerpages-site
    status: Succeeded
    outputs:
      siteUrl: https://<...>.powerappsportals.com
```

It is a superset of `realrun-config.json` (which remains the teardown contract) and lets a human
read the run as an Infrastructure-as-Code state file.

## Phase 4 — Plan

- Use the `Consultant` / `team-planning` skill to produce a real plan for the JobSite slice.
- Save the plan into the work dir (e.g. `plan/` or `plan.md`). It should name the tables,
  columns (including the **file column**), relationships, the plugin's server-side rule, the
  code app screens, and the Power Pages surface.
- **Author `provision.manifest.yaml`** (schema `provision-manifest/v1`) in the work dir — the
  ordered desired-state manifest for this run, in dependency order: `environment` → the code-apps
  `environment-setting` + the `solution` → the `code-app` and the `powerpages-site`. This is the
  Infrastructure-as-Code description of the real-environment run; each resource carries its params **inline**
  and declares its `verify` (e.g. the portal's `verify.minSiteLanguages: 1`). Dependencies are
  implied by order — there is no `dependsOn`.

## Phase 5 — Build (use the skills; produce real artifacts)

Build a **thin but complete full-stack slice** — every layer real, nothing stubbed as a README:

- **Data model** — a solution with publisher prefix `jssite` containing:
  - `Job` (title, description, status/choice).
  - `Application` (candidate name/email, **`Résumé` file column**, status choice with a
    controlled lifecycle e.g. *Submitted → Screening → Interview → Offer/Rejected*).
  - `Job 1:N Application` relationship.
- **Server-side logic** — a **plugin** (real C# or the repo's supported approach) that enforces
  the Application status transition rules (reject illegal jumps), so the rule holds regardless
  of client.
- **Code app** — a Power Apps code app (React/Vite per the code-apps skill) for recruiters to
  review applications, change status (and see the plugin block illegal transitions), and
  **download the résumé** from the file column.
- **Power Pages** — a public surface where an applicant can apply to a Job and **upload a
  résumé** into the file column (real portal artifacts + table permissions + Web API/file
  handling, not just a README).
  - **Provision the site correctly:** let the activation API create the website record — do
    **not** hand-create an `mspp_website` / `powerpagesite` row in Dataverse and then activate
    against it, and only ever use `templateName: DefaultPortalTemplate`. After activation,
    **verify the site has ≥ 1 site language** (`powerpagesitelanguages`). 0 languages is a
    half-provisioned "zombie" that crashes the admin "list active sites" view — delete it
    (management record + the Dataverse `powerpagesite` row + its `powerpagecomponents`) and
    re-activate cleanly.

Keep all source under the work dir.

## Phase 6 — Deploy

- Deploy the solution/components to the new environment (import solution, push the code app,
  upload the portal). Capture the commands and outputs.

## Phase 7 — Verify in situ

Prove it actually works against the live env, and capture evidence (responses, screenshots,
or saved payloads) into the work dir:

1. **File-column round-trip** — upload a résumé (via the portal or Web API), then download it
   back through the code app / Web API and confirm the bytes match.
2. **Server-side transition enforcement** — attempt an illegal status jump directly via the
   Web API (bypassing the UI) and confirm the plugin rejects it; confirm a legal transition
   succeeds.
3. **Portal reachable** — the apply page loads and accepts a submission.

## Phase 8 — Report

End with a concise report saved into the work dir (e.g. `REPORT.md`):

- What was built and deployed, with the env URL.
- The three verifications and their results (pass/fail + evidence paths).
- **Lessons learned** — anywhere a skill was ambiguous, made you guess, or led to rework.
  Write these so they can be harvested back into the skills (see `npm run harvest`).
- A one-line reminder: *env still live — run `npm run realrun:teardown` to delete it.*

---

## Definition of done

- Real Sandbox environment created and configured; `realrun-config.json` written and accurate.
- All four layers deployed (data model, plugin, code app, Power Pages) — real artifacts.
- All three in-situ verifications attempted, with evidence captured.
- Report written. Environment left running for inspection (teardown is the operator's step).

## Guardrails

- Never rename the environment away from the `zzskill-realrun-` prefix.
- Never delete any environment yourself — teardown is a separate, guarded script.
- Prefer the repo's skills and their conventions over ad-hoc approaches; if you must deviate,
  record why (it's a lesson).
- Don't abbreviate or defer ("I'll create the key files…"). Deliver the whole slice.
- Never pre-create a Power Pages website record and then template-activate it; let activation
  create the record and verify ≥ 1 site language afterwards (0 = a broken "zombie" site).
