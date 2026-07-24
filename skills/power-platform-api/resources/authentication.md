# Power Platform API — Authentication

To call the Power Platform API you send a Microsoft Entra **bearer token** with every
request — see [Power Platform API authentication](https://learn.microsoft.com/en-us/power-platform/admin/programmability-authentication-v2).

- **Scope (resource):** `https://api.powerplatform.com/.default`
- **Power Platform API app (client) GUID:** `8578e004-a5c6-46e7-913e-12f58912df43`
- **Environment Management Settings needs TWO delegated scopes** — grant **both**:
  `EnvironmentManagement.Settings.Read` (id `7107eb22-bdfb-4e2b-b5f3-8aa114795f6a`) for the
  GET read-back **and** `EnvironmentManagement.Settings.ReadWrite` (id
  `7a11470a-3968-43d4-af14-8fc4e6afcec1`) for the POST/PATCH write. The write scope alone
  makes the write succeed but then **403s on the read-back verify**.
- The API accepts **delegated** permissions. Service principals authenticate too, but
  their effective rights come from an **RBAC role** (for example, environment admin),
  not from application permissions.

> **Why a purpose-built app registration is required.** A stock
> `az account get-access-token --resource https://api.powerplatform.com` token carries
> `Environments.Read` and `PowerPages.Websites.*` but **not** `Settings.*`, so it **403s**
> on the settings endpoint, and `pac` has no equivalent. Register the app **once per
> tenant**; every later call just acquires a token against it.

## Step 1 (one-time) — register an Entra app for the Power Platform API

Done **once per tenant by an admin**. It produces a **client (application) ID** that
every later token request reuses; it is not a per-run step.

```bash
az login

# 1. Create a single-tenant app registration
az ad app create --display-name "Power Platform Admin SDK" --sign-in-audience AzureADMyOrg
# → note the returned appId (this is your CLIENT_ID)

# 2. Create the service principal for it
az ad sp create --id <app-id>

# 3. Add the Power Platform API delegated permissions you need. 8578e004-... is the
#    Power Platform API. For environment management settings, add BOTH scopes:
#    Read (7107eb22-...) for the read-back verify AND ReadWrite (7a11470a-...) for the write.
az ad app permission add --id <app-id> \
  --api 8578e004-a5c6-46e7-913e-12f58912df43 \
  --api-permissions 7107eb22-bdfb-4e2b-b5f3-8aa114795f6a=Scope \
  --api-permissions 7a11470a-3968-43d4-af14-8fc4e6afcec1=Scope

# 4. Grant tenant admin consent so users aren't prompted individually
az ad app permission admin-consent --id <app-id>

# 5. Add the native-client redirect URI for interactive (delegated) sign-in
az ad app update --id <app-id> \
  --public-client-redirect-uris https://login.microsoftonline.com/common/oauth2/nativeclient
```

Both `Settings.*` scopes are added in step 3 and consented in step 4 (see the scope rule
above). The [Permission reference](https://learn.microsoft.com/en-us/rest/api/power-platform/)
lists other scope IDs.

If the Power Platform API doesn't appear in the permission picker, create its service
principal first: `az ad sp create --id 8578e004-a5c6-46e7-913e-12f58912df43`.

## Step 2 — get a token

### Interactive (delegated user) — recommended when a dev/admin is present

The signed-in user's own privileges apply, so the account must be able to manage the
target environment (environment admin or Power Platform admin).

```powershell
# Uses MSAL.PS. Install once: Install-Module MSAL.PS -Scope CurrentUser
Import-Module MSAL.PS
$auth = Get-MsalToken -ClientId '<your-app-client-id>' -Scope 'https://api.powerplatform.com/.default'
$headers = @{ Authorization = "Bearer $($auth.AccessToken)" }
```

Equivalent with Azure PowerShell (no MSAL.PS module):

```powershell
Connect-AzAccount
$token = (Get-AzAccessToken -ResourceUrl 'https://api.powerplatform.com').Token
$headers = @{ Authorization = "Bearer $token" }
```

### Confidential (service principal) — CI / automation

Client-credentials needs no user and no extra module. The SP must hold an RBAC role on
the environment (e.g. environment admin) for management operations to be authorized.

```powershell
$tenantId     = '<tenant-id>'
$clientId     = '<your-app-client-id>'
$clientSecret = '<client-secret>'

$body = @{
    client_id     = $clientId
    scope         = 'https://api.powerplatform.com/.default'
    client_secret = $clientSecret
    grant_type    = 'client_credentials'
}
$resp = Invoke-RestMethod -Method Post `
    -Uri "https://login.microsoftonline.com/$tenantId/oauth2/v2.0/token" `
    -ContentType 'application/x-www-form-urlencoded' -Body $body
$headers = @{ Authorization = "Bearer $($resp.access_token)" }
```

## Step 3 — call the API

Send the `Authorization: Bearer <token>` header with every request. A quick smoke test:

```powershell
$envs = Invoke-RestMethod `
  -Uri 'https://api.powerplatform.com/environmentmanagement/environments?api-version=2024-10-01' `
  -Headers $headers
$envs.value | Format-Table name, @{n='displayName';e={$_.properties.displayName}}
```

For writing environment settings, see
[`environment-management-settings.md`](environment-management-settings.md).

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| **403 InsufficientDelegatedPermissions** on `/settings` | Token lacks a required scope. Writes need `EnvironmentManagement.Settings.ReadWrite`; the **GET read-back also needs `EnvironmentManagement.Settings.Read`** — a common trap: the write succeeds, then the verify 403s. Grant + consent **both** (Step 1) and use your app registration's client ID, not a stock `az`/`pac` token. |
| **AADSTS65001 / "needs admin approval"** | Admin consent not granted: `az ad app permission admin-consent --id <app-id>`. |
| **401 unauthorized** for the SP | The service principal has no RBAC role on the environment. Assign it environment admin. |
| **`Get-MsalToken -Interactive` hangs / "operation has timed out"** | The embedded/WAM interactive broker can stall. Use **`-DeviceCode`** instead. And because MSAL.PS's token cache is **per-process**, a later `-Silent` acquisition in a *different* terminal fails with *"No account or login hint was passed"* — so **acquire the token and make the API call in the SAME script/command** (e.g. get the token then invoke `Set-EnvironmentManagementSetting.ps1 -AccessToken $token` in one run). |
| **"Power Platform API" not in picker** | `az ad sp create --id 8578e004-a5c6-46e7-913e-12f58912df43`, then retry. |
