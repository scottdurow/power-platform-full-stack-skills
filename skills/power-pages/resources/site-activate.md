# Activate Power Pages Site

## Contents

- [Core Principles](#core-principles)
- [Workflow](#workflow)
- [Phase 1: Verify Prerequisites](#phase-1-verify-prerequisites)
- [Phase 2: Gather Parameters](#phase-2-gather-parameters)
- [Phase 3: Confirm](#phase-3-confirm)
- [Phase 4: Activate & Poll](#phase-4-activate--poll)
- [Phase 5: Present Summary](#phase-5-present-summary)
- [Important Notes](#important-notes)
Provision a new Power Pages website in a Power Platform environment via the Power Platform REST API.

> **Prerequisite:** This skill expects an existing Power Pages code site created via `/power-pages:create-site`. Run that skill first if the site does not exist yet.

## Core Principles

- **Cloud-aware URL resolution** — Never hardcode API base URLs or site URL domains. Always derive them from the Cloud value returned by `pac auth who`.
- **Token handling** — Use Azure CLI tokens directly (`az account get-access-token --resource "https://api.powerplatform.com/"`). Refresh before each major API call.
- **Confirm before mutating** — Always present the full activation parameters to the user and get explicit approval before POSTing to the websites API. **🔒 MANDATORY CONSENT** — site activation creates Azure AD apps, DNS records, and Azure resources that cannot be easily undone.
- **Query the API first** — When diagnosing provisioning failures, always query the Power Platform REST API (`GET /websites`) before trying permission checklists or other troubleshooting. The API response contains the actual error state.
- **`pac pages list` does NOT show provisioning status** — It only shows website records from Dataverse. Use the Power Platform REST API to check actual provisioning status (`status` field: `OperationComplete`, `StateDeployingApplication`, `StateErrorConfiguration`, etc.).
- **`templateName` is MANDATORY — always `DefaultPortalTemplate`.** The websites API POST body **must** include `templateName: "DefaultPortalTemplate"`. NEVER omit it — the API rejects the request with error `A018` / *"Parameter cannot be null or empty: TemplateName"*. NEVER guess other names such as `BlankPortalTemplate` or `StarterLayoutTemplate` — they return `A008` / *"Template not available"*. The vetted `scripts/activate-site.js` already sets this correctly, so **prefer running the script over hand-rolling the API call.**
- **NEVER pre-create the website record and then activate against it.** Do **not** manually insert an `mspp_website` / `powerpagesite` row in Dataverse and pass its id as `websiteRecordId`. Only reuse a `websiteRecordId` for a site the **platform itself** created in a previous activation. Activating against a hand-created record yields a **half-provisioned "zombie" site**: the management plane reports success but the Dataverse content tree (site language + pages) is never populated. When in doubt, pass `$null` and let the API create the record.
- **`OperationComplete` is NOT proof of a healthy site — verify content (Phase 4.4).** The management plane can report `OperationComplete` while the Dataverse content is empty. A real site has **≥ 1 `powerpagesitelanguage`** row and dozens+ of `powerpagecomponents`. A site with **0 languages** is a zombie that **crashes the maker/admin "list active sites" view** with a system error. Always verify a site language exists after activation — 0 languages means delete and re-activate.

> **This implements the `powerpages-site` resource** of the [Provisioning Standard](../../powerplatform-alm/resources/provisioning-standard.md). Its desired state is a `powerpages-site` resource declared inline in `provision.manifest.yaml` (`params`: `siteName`, `subdomain`, `templateName: DefaultPortalTemplate`, and `verify.minSiteLanguages: 1`); `scripts/activate-site.js` is the idempotent **apply** whose `status` field already speaks the standard's vocabulary (`Succeeded` / `IncompleteProvisioning` / `Failed`). The two rules above — never pin a hand-made `websiteRecordId`, and verify **≥ 1 site language** before claiming success — are the standard's two Power Pages anti-"zombie" invariants.

**Initial request:** $ARGUMENTS

## Workflow

1. **Phase 1: Verify Prerequisites** — PAC CLI auth + Azure CLI login + activation status check via REST API
2. **Phase 2: Gather Parameters** — Site name, subdomain, website record ID
3. **Phase 3: Confirm** — Present all parameters to user for approval
4. **Phase 4: Activate & Poll** — POST to websites API + poll Operation-Location URL
5. **Phase 5: Present Summary** — Show site URL, suggest next steps

---

## Phase 1: Verify Prerequisites

**Goal:** Ensure PAC CLI is installed and authenticated, verify Azure CLI login, and check current provisioning status via the REST API.

### Actions

#### 1.1 Verify PAC CLI

Run `pac help` to check if the PAC CLI is installed and available on the system PATH.

```powershell
pac help
```

**If the command fails** (command not found / not recognized):

1. Tell the user: "PAC CLI is not installed. You can install it by running:"

   ```powershell
   dotnet tool install --global Microsoft.PowerApps.CLI.Tool
   ```

2. If `dotnet` is also not available, direct the user to <https://aka.ms/PowerPlatformCLI> for full installation instructions.
3. After installation, verify by running `pac help` again.

#### 1.2 Check Authentication

Run `pac auth who` to check current authentication status.

```powershell
pac auth who
```

**If authenticated**: Extract these values from the output:

- **Environment ID** — the GUID after `Environment ID:`
- **Organization ID** — the GUID after `Organization ID:` (this is the Dataverse org ID)
- **Cloud** — the value after `Cloud:` (e.g., `Public`, `UsGov`, `UsGovHigh`, `UsGovDod`, `China`)

**If not authenticated**: Follow the same authentication flow as `deploy-site` — ask the user for their environment URL and run `pac auth create --environment "<URL>"`.

#### 1.3 Verify Azure CLI Login

Verify the user is logged in to Azure CLI (needed for Power Platform API tokens):

```powershell
az account show
```

**If `az` is not installed or not logged in**: Instruct the user to install Azure CLI and run `az login`.

#### 1.4 Check Provisioning Status via REST API

> **IMPORTANT:** Use the Power Platform REST API to check provisioning status — NOT `pac pages list`. `pac pages list` only shows Dataverse website records and does NOT report provisioning state.

Query the Power Platform websites API directly:

```powershell
$envId = "<ENVIRONMENT_ID>"  # From pac auth who
$ppToken = (az account get-access-token --resource "https://api.powerplatform.com/" --query accessToken -o tsv)
$headers = @{ Authorization = "Bearer $ppToken"; Accept = "application/json" }

$websites = Invoke-RestMethod -Uri "https://api.powerplatform.com/powerpages/environments/$envId/websites?api-version=2022-03-01-preview" -Headers $headers
$websites.value | ForEach-Object { [PSCustomObject]@{ Name = $_.name; Id = $_.id; Status = $_.status; SiteUrl = $_.siteUrl } } | Format-Table -AutoSize
```

Evaluate the result:

| Status | Action |
|---|---|
| `OperationComplete` | Site is already provisioned. Show `siteUrl` to user. Skip to Phase 5. |
| `StateDeployingApplication` | Provisioning is in progress. Wait and re-poll (see Phase 4.2). |
| `StateErrorConfiguration` | **Terminal failure.** Cannot retry in-place. Must delete and re-create (see Phase 4.3 Retry Strategy). |
| `OperationFailed` | Failed. Check error details. May be transient — try delete-and-retry (Phase 4.3). |
| No matching website | Not yet activated. Proceed to Phase 2. |

> **Trial site capacity is tenant-wide.** If the environment uses a trial license, the trial site capacity limit (typically 1 active site) applies across the entire tenant — not per environment. If activation fails with a capacity error, check all environments in the tenant for existing trial sites.

### Output

- PAC CLI installed and authenticated
- Environment ID, Organization ID, and Cloud value extracted
- Azure CLI login confirmed
- Provisioning status checked via REST API (already provisioned → stop early, not provisioned → continue, failed → handle)

---

## Phase 2: Gather Parameters

**Goal:** Determine the site name, generate or accept a subdomain, and look up the website record ID needed for the activation API call.

### Actions

#### 2.1 Read Site Name

Look for `powerpages.config.json` in the current directory or one level of subdirectories using `Glob`:

```text
**/powerpages.config.json
```

Read the file and extract the `siteName` field. If not found, ask the user for the site name using `vscode/askQuestions`.

#### 2.2 Generate Subdomain Suggestion

> **CRITICAL — This step is MANDATORY. You MUST ask the user about the subdomain before proceeding. Do NOT skip this step or auto-select a subdomain without user input.**

Run the subdomain generator script to create a random suggestion:

```powershell
node scripts/generate-subdomain.js
```

This outputs a string like `site-a3f2b1`. Resolve the correct site URL domain from the **Cloud** value obtained in Phase 1.2:

| Cloud | Site URL Domain |
|---|---|
| `Public` | `powerappsportals.com` |
| `UsGov` | `powerappsportals.us` |
| `UsGovHigh` | `high.powerappsportals.us` |
| `UsGovDod` | `appsplatform.us` |
| `China` | `powerappsportals.cn` |

Present the generated subdomain to the user and ask them to accept or enter their own using `vscode/askQuestions`:

| Question | Header | Options |
|----------|--------|---------|
| Your site subdomain will be: **`<suggestion>`** (full URL: `https://<suggestion>.<siteUrlDomain>`). Would you like to use this subdomain or enter your own? | Subdomain | Use `<suggestion>` (Recommended), Enter a custom subdomain |

**If custom**: The user provides their own subdomain via "Other" free text input. Validate it is lowercase, alphanumeric with hyphens only, and 3-50 characters.

#### 2.3 Get Website Record ID

Look up the website record ID. Try the Power Platform REST API first, then fall back to `pac pages list`:

**Option A (Preferred): Power Platform REST API*** — Already queried in Phase 1.4. If a website record was found matching the site name, use its `id` as the `websiteRecordId`.

> **⚠️ Only reuse a `websiteRecordId` the platform itself created.** Reusing the record from a previous *activation* of this same site is correct. NEVER pass the id of a website record that was inserted **manually** in Dataverse — activating against a hand-created record produces a half-provisioned "zombie" site (0 languages) that crashes the admin "list active sites" view. If you are unsure how the record came to exist, treat it as unsafe and use `$null`.

**Option B (Fallback): PAC CLI**

```powershell
pac pages list
```

Parse the output to find the website record that matches the site name. Extract the `Website Record ID` (GUID).

If neither method returns a result — or if the only record you found was created manually rather than by a prior activation — set `websiteRecordId` to `$null`. The API will create a fresh website record and populate its content correctly. **Creating a new record is always safer than binding to a suspect one.**

### Output

- Site name determined (from config file or user input)
- Subdomain chosen (generated or custom)
- Website record ID resolved (GUID or null)

---

## Phase 3: Confirm

**Goal:** Present all activation parameters to the user and get explicit approval before making the API call.

### Actions

Present all activation parameters to the user using `vscode/askQuestions`:

| Question | Header | Options |
|----------|--------|---------|
| Ready to activate your Power Pages site with these settings:\n\n- **Site name**: `<siteName>`\n- **Subdomain**: `<subdomain>.powerappsportals.com`\n- **Environment ID**: `<environmentId>`\n\nProceed with activation? | Activate | Yes, activate the site (Recommended), No, cancel |

**If "No"**: Stop the skill and inform the user they can re-run it later.

**If "Yes"**: Proceed to Phase 4.

### Output

- User has explicitly approved the activation parameters

---

## Phase 4: Activate & Poll

**Goal:** POST to the Power Platform websites API to start provisioning, poll the Operation-Location URL until completion, and report the result.

### Actions

#### 4.1 POST Activation Request

**Preferred — run the vetted `activate-site.js` script.** It performs the POST **and** the polling loop (Phase 4.2) in a single step: it sets the mandatory `templateName`, resolves the cloud-aware API base URL, polls the `Operation-Location` URL, and refreshes the Azure CLI token during long provisioning cycles. Hand-rolling the API call is the single most common cause of provisioning failures (missing or wrong `templateName`) — use the script unless it is unavailable.

```powershell
node scripts/activate-site.js `
  --siteName "<SITE_NAME>" `
  --subdomain "<SUBDOMAIN>" `
  --organizationId "<ORGANIZATION_ID>" `
  --environmentId "<ENVIRONMENT_ID>" `
  --cloud "<CLOUD>" `
  --websiteRecordId "<WEBSITE_RECORD_ID>"   # omit this line to create a new website record
```

The script prints a JSON result to stdout:

| Result | Meaning / Next step |
|---|---|
| `{ "status": "Succeeded", "siteUrl": "https://..." }` | Provisioning complete — **skip Phase 4.2** and go to Phase 5. |
| `{ "status": "Failed", "errorCode": "...", "error": "..." }` | Rejected — see the error table at the end of Phase 4. |
| `{ "status": "Running", ... }` | Still provisioning after 5 minutes — poll manually (Phase 4.2) or check the admin center. |
| `{ "status": "IncompleteProvisioning", ... }` | Management plane finished but the site has **0 languages** (a "zombie"). Do NOT treat as success — delete the site and re-activate with **no** `websiteRecordId` (see Phase 4.4). |

**Manual fallback (only if the script cannot be run).** Build and execute the activation POST using inline PowerShell — the `$body` **must** include `templateName = "DefaultPortalTemplate"`:

```powershell
$envId = "<ENVIRONMENT_ID>"
$orgId = "<ORGANIZATION_ID>"
$siteName = "<SITE_NAME>"
$subdomain = "<SUBDOMAIN>"
$websiteRecordId = "<WEBSITE_RECORD_ID>"  # $null if new

# Resolve API base URL from Cloud value
$cloud = "<CLOUD>"  # From pac auth who
$apiBase = switch ($cloud) {
  "Public"    { "https://api.powerplatform.com" }
  "UsGov"     { "https://api.gov.powerplatform.microsoft.us" }
  "UsGovHigh" { "https://api.high.powerplatform.microsoft.us" }
  "UsGovDod"  { "https://api.appsplatform.us" }
  "China"     { "https://api.powerplatform.partner.microsoftonline.cn" }
  default     { "https://api.powerplatform.com" }
}

# Resolve site URL domain from Cloud
$siteDomain = switch ($cloud) {
  "Public"    { "powerappsportals.com" }
  "UsGov"     { "powerappsportals.us" }
  "UsGovHigh" { "high.powerappsportals.us" }
  "UsGovDod"  { "appsplatform.us" }
  "China"     { "powerappsportals.cn" }
  default     { "powerappsportals.com" }
}

# Get token
$ppToken = (az account get-access-token --resource "https://api.powerplatform.com/" --query accessToken -o tsv)
$headers = @{
  Authorization = "Bearer $ppToken"
  "Content-Type" = "application/json"
  Accept = "application/json"
}

# Build request body — templateName is MANDATORY (see Core Principles)
$body = @{
  name = $siteName
  subdomain = $subdomain
  templateName = "DefaultPortalTemplate"
  dataverseOrganizationId = $orgId
  selectedBaseLanguage = 1033
  siteVisibility = "public"
}
if ($websiteRecordId) { $body.websiteRecordId = $websiteRecordId }

$bodyJson = $body | ConvertTo-Json -Depth 5

# POST to websites API
$response = Invoke-WebRequest -Method POST `
  -Uri "$apiBase/powerpages/environments/$envId/websites?api-version=2022-03-01-preview" `
  -Headers $headers `
  -Body $bodyJson `
  -UseBasicParsing

# Extract Operation-Location URL for polling
$opUrl = $response.Headers["Operation-Location"]
Write-Host "Status: $($response.StatusCode)"
Write-Host "Operation-Location: $opUrl"
```

**Expected response:** `202 Accepted` with an `Operation-Location` header URL.

#### 4.2 Poll Operation-Location URL

> **CRITICAL: Poll the `Operation-Location` URL, NOT the `GET /websites/{id}` endpoint.** The Operation-Location URL follows the Azure async operation pattern and provides granular operation status. The `GET /websites/{id}` endpoint shows the website record's persistent state, which lags behind and doesn't always reflect the current provisioning step.

Poll the operation URL every 15 seconds for up to 10 minutes:

```powershell
$opUrl = "<OPERATION_LOCATION_URL>"  # From 4.1 response
$maxAttempts = 40  # 40 × 15s = 10 minutes
$attempt = 0

do {
  Start-Sleep -Seconds 15
  $attempt++

  # Refresh token periodically (every 5 minutes)
  if ($attempt % 20 -eq 0) {
    $ppToken = (az account get-access-token --resource "https://api.powerplatform.com/" --query accessToken -o tsv)
  }

  $pollHeaders = @{ Authorization = "Bearer $ppToken"; Accept = "application/json" }
  $result = Invoke-RestMethod -Uri $opUrl -Headers $pollHeaders

  Write-Host "Poll $attempt : $($result.operationStatus)"

  if ($result.operationStatus -eq "OperationComplete") {
    Write-Host "Provisioning complete!"
    Write-Host "Site URL: $($result.siteUrl)"
    break
  }
  if ($result.operationStatus -eq "OperationFailed") {
    Write-Host "Provisioning failed: $($result | ConvertTo-Json -Depth 3)"
    break
  }
} while ($attempt -lt $maxAttempts)

if ($attempt -ge $maxAttempts) {
  Write-Host "Polling timed out after 10 minutes. Check admin center for status."
}
```

#### Handle Results

| `operationStatus` | Action |
|---|---|
| `OperationComplete` | Provisioning succeeded. Extract `siteUrl`. Proceed to Phase 5. |
| `OperationFailed` | Check error details. See Phase 4.3 for retry strategy. |
| Still `OperationInProgress` after timeout | Inform user it may take up to 15 minutes. Provide the Operation-Location URL so they can poll manually. |

| Error scenario | Action |
|---|---|
| `400` + `A018` / *"Parameter cannot be null or empty: TemplateName"* | The POST body is missing `templateName`. Add `templateName = "DefaultPortalTemplate"` (or use `scripts/activate-site.js`, which sets it). |
| `400` + `A008` / *"Template not available"* | A wrong template name was used (e.g., `BlankPortalTemplate`, `StarterLayoutTemplate`). The only supported value is `DefaultPortalTemplate`. |
| Maker/admin **"list active sites"** shows a *system error*; the site has **0 `powerpagesitelanguage`** rows | Half-provisioned **"zombie"** site — management plane `OperationComplete` but Dataverse content empty. Usually caused by activating against a **manually pre-created** website record. Delete it (Phase 4.3 DELETE **plus** the Dataverse `powerpagesite` row + its `powerpagecomponents`), then re-activate with `websiteRecordId = $null`. |
| `400` + SubdomainConflict | Subdomain already taken. Loop back to Phase 2.2 for a new subdomain. |
| `401` | Token expired. Run `az login` and retry. |
| `403` | Insufficient permissions. User needs "Power Pages site creator" or "System Administrator" role. |
| `409` | Website already exists. Redirect to `/power-pages:deploy-site`. |
| `429` or `5xx` | Throttling or server error. Wait 30 seconds and retry once. |

#### 4.3 Retry Strategy for Persistent Failures

> **`StateErrorConfiguration` is a TERMINAL state.** You cannot retry a provisioning record that has reached this state. The record must be DELETED first, then a new activation POST can be attempted.

If provisioning fails with `StateErrorConfiguration` or `OperationFailed`:

1. **Delete the failed provisioning record:**

   ```powershell
   # Get the website ID from the failed activation
   $websiteId = "<WEBSITE_ID>"  # From the POST response or GET /websites query
   $ppToken = (az account get-access-token --resource "https://api.powerplatform.com/" --query accessToken -o tsv)
   $headers = @{ Authorization = "Bearer $ppToken" }

   Invoke-RestMethod -Method DELETE `
     -Uri "$apiBase/powerpages/environments/$envId/websites/$websiteId`?api-version=2022-03-01-preview" `
     -Headers $headers

   Write-Host "Deleted failed provisioning record: $websiteId"
   ```

   > **Note — the management DELETE does NOT cascade to Dataverse.** It removes the management-plane record only. If a `powerpagesite` / `mspp_website` row remains (check `GET {orgUrl}/api/data/v9.2/powerpagesites`), delete it too — first its `powerpagecomponents` (`_powerpagesiteid_value eq <recordId>`), then the `powerpagesites(<recordId>)` row — otherwise the leftover, content-less record resurfaces as a zombie.

2. **Wait 30 seconds** for cleanup to propagate:

   ```powershell
   Start-Sleep -Seconds 30
   ```

3. **Re-run the activation POST** (Phase 4.1) with the same parameters.

4. **If it fails 3 times:**
   - Check trial capacity: trial site limits are **tenant-wide**, not per-environment. Run:

     ```powershell
     # Check all environments for existing websites
     $envs = (Invoke-RestMethod -Uri "$apiBase/powerpages/environments?api-version=2022-03-01-preview" -Headers $headers).value
     foreach ($env in $envs) {
       $sites = (Invoke-RestMethod -Uri "$apiBase/powerpages/environments/$($env.id)/websites?api-version=2022-03-01-preview" -Headers $headers).value
       if ($sites) { $sites | ForEach-Object { Write-Host "$($env.id): $($_.name) - $($_.status)" } }
     }
     ```

   - If capacity is the issue, the user must delete an existing trial site or purchase additional capacity.
   - Escalate to the user with the specific error details.

> **Do NOT attempt to "retry" a failed provisioning record in-place.** `StateErrorConfiguration` records cannot transition back to a healthy state. The record must be deleted first.

#### 4.4 Verify the Site Actually Provisioned (anti-"zombie" check)

> **MANDATORY.** `OperationComplete` only confirms the management plane finished. You MUST confirm the Dataverse content populated, or you can ship a **"zombie" site** that crashes the maker/admin **"list active sites"** view with a system error.

`scripts/activate-site.js` performs this check automatically and returns `status: "IncompleteProvisioning"` when it fails — if you used the script and got `Succeeded`, this is already done. If you activated **manually**, verify it yourself: the site must have **≥ 1 site language**.

```powershell
$orgUrl = (pac env who | Select-String 'Environment URL:\s*(https://\S+)').Matches.Groups[1].Value.TrimEnd('/')
$dvToken = (az account get-access-token --resource "$orgUrl/" --query accessToken -o tsv)
$dvHeaders = @{ Authorization = "Bearer $dvToken"; Accept = "application/json"; "OData-Version" = "4.0" }
$recId = "<WEBSITE_RECORD_ID>"  # the site's Dataverse powerpagesiteid / mspp_websiteid
$langs = Invoke-RestMethod -Headers $dvHeaders `
  -Uri "$orgUrl/api/data/v9.2/powerpagesitelanguages?`$filter=_powerpagesiteid_value eq $recId&`$count=true&`$top=1"
Write-Host "Site languages: $($langs.'@odata.count')"
```

- **≥ 1 language** → healthy. Proceed to Phase 5.
- **0 languages** → **zombie site.** Do NOT report success. Delete it (the management record via the Phase 4.3 DELETE **and** the Dataverse `powerpagesite` row + its `powerpagecomponents` — the management DELETE does **not** cascade to Dataverse), then re-activate from scratch with `websiteRecordId = $null`.

### Output

- Provisioning status resolved (Succeeded with `siteUrl`, Failed with error details and retry strategy, or Running with timeout advisory and Operation-Location URL)

---

## Phase 5: Present Summary

**Goal:** Show the user the final site URL and suggest next steps.

### Actions

#### 5.1 Show Results

> Only present success **after Phase 4.4 confirms ≥ 1 site language.** If the site has 0 languages it is a zombie — do not report success; delete it and re-activate.

Present the activation summary:

```
Power Pages site activated successfully!

  Site Name:  <siteName>
  Site URL:   <siteUrl>
  Environment: <environmentName> (<environmentId>)
  Status:     Provisioned
```

#### 5.2 Suggest Next Steps

After the summary, suggest:

- Set up the data model: `/power-pages:setup-datamodel`
- Add sample data: `/power-pages:add-sample-data`
- View the site in the browser at the provisioned URL (note: it may take a few minutes for DNS to propagate)
- **Set site visibility to Public** (required for local dev with Bearer auth) — this can only be done in the Power Pages admin center UI

### Output

- Activation summary presented with site URL
- Next steps suggested to the user

---

## Important Notes

### Progress Tracking

Use `manage_todo_list` at the start to track progress through each phase:

| Task | Description |
|------|-------------|
| Phase 1 | Verify Prerequisites — PAC CLI auth, Cloud detection, Azure CLI login, provisioning status via REST API |
| Phase 2 | Gather Parameters — site name, subdomain, website record ID |
| Phase 3 | Confirm — user approval of activation parameters |
| Phase 4 | Activate & Poll — POST to websites API, poll Operation-Location URL, handle result |
| Phase 5 | Present Summary — show site URL and next steps |

Mark each task complete with `manage_todo_list` as you finish each phase.

### Key Decision Points

- **Phase 1.2**: If not authenticated, must authenticate before proceeding — cannot skip.
- **Phase 1.4**: If site is already provisioned (`OperationComplete`), stop early — do NOT proceed to Phase 2.
- **Phase 1.4**: If `StateErrorConfiguration`, inform user and offer delete-and-retry (Phase 4.3).
- **Phase 2.2**: User may accept the generated subdomain or provide a custom one — validate custom input. **🔒 MANDATORY CONSENT** — always ask.
- **Phase 3**: User must explicitly approve activation. **🔒 MANDATORY CONSENT** — if declined, stop the skill entirely.
- **Phase 4.2**: On 400 (subdomain taken), loop back to Phase 2.2 and re-POST — do not abort.
- **Phase 4.2**: On 409 (site already exists), redirect user to `/power-pages:deploy-site` instead.
- **Phase 4.2**: On timeout (still in progress after 10 minutes), do not treat as failure — provide the Operation-Location URL for manual polling.
- **Phase 4.3**: On `StateErrorConfiguration`, delete the failed record and retry. Do NOT attempt to fix it in-place.

### Consent Markers

- **🔒 MANDATORY CONSENT** — Irreversible actions that MUST have explicit user approval, even if the user said "don't stop" or "do everything automatically"
- **ℹ️ PROGRESS CHECK** — Informational pauses that can be auto-answered in autonomous mode

**Begin with Phase 1: Verify Prerequisites**
