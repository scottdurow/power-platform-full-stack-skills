# Azure AD App Configuration for Power Pages Local Development

Step-by-step guide for configuring the portal's own Azure AD (Entra ID) application to enable
local development authentication against the Power Pages Dataverse Web API using v1 implicit grant.

> **CRITICAL: Do NOT create a new app registration.** Power Pages creates its own Azure AD app named `Portals-{SiteName}` during site provisioning. You must configure this existing app — not create a new one.

---

## v1 Implicit Grant Setup (Required)

### Step 1: Find the Portal's Azure AD App

Power Pages automatically creates an Azure AD app during site provisioning. Find it:

1. **Via Azure CLI:**

   ```powershell
   az ad app list --display-name "Portals-" --query "[].{name:displayName, appId:appId}" -o table
   ```

   Look for the app matching your site name (e.g., `Portals-Contoso Portal`).

2. **Via Azure Portal:**
   - Go to [Azure Portal](https://portal.azure.com) > **Azure Active Directory** > **App registrations** > **All applications**
   - Search for `Portals-`
   - Select the app matching your site name

### Step 2: Note Key Values

From the app's **Overview** page, note:

| Value | Where to Find | Used In |
|---|---|---|
| Application (client) ID | Overview page | `VITE_CLIENT_ID` |
| Directory (tenant) ID | Overview page | `VITE_TENANT_ID` |

### Step 3: Configure Redirect URIs (Web Platform)

1. Go to **Authentication** in the app registration
2. Under **Web** > **Redirect URIs**, add:
   - `http://localhost:5173/`
   - `http://localhost:5174/`
3. **IMPORTANT:** Add these under the **Web** platform section, NOT under "Single-page application"
   - SPA platform uses PKCE/auth-code flow → produces v2 tokens → Power Pages rejects them
   - Web platform with implicit grant → produces v1 tokens → Power Pages accepts them

### Step 4: Enable Implicit Grant

1. Under **Authentication** > **Implicit grant and hybrid flows**:
   - Check **ID tokens** (required for v1 implicit grant)
   - Access tokens can remain unchecked (we use `id_token`, not `access_token`)

### Step 5: Configure API Permissions (if not already set)

The portal app typically has Dynamics CRM permissions pre-configured. Verify:

1. Go to **API permissions**
2. Check for **Dynamics CRM** > `user_impersonation` (Delegated)

If missing, add it:

1. Click **+ Add a permission**
2. Select **APIs my organization uses**
3. Search for **Dynamics CRM**

> **IMPORTANT:** There are TWO Dynamics CRM service principals in Azure AD:
>
> - **Dynamics CRM** (AppId: `00000007-0000-0000-c000-000000000000`) — This is the correct one
> - **Dataverse** (AppId: `00000007-0000-0ff1-ce00-000000000000`) — Do NOT use this one
>
> Select **Dynamics CRM** (`00000007-0000-0000-c000-000000000000`).

4. Select **Delegated permissions**
5. Check **user_impersonation**
6. Click **Add permissions**
7. If required by your org, click **Grant admin consent**

#### Adding Permissions via Azure CLI

When using `az ad app permission`, you must use **GUIDs**, not permission names:

```powershell
# Find the Dynamics CRM service principal GUID in your tenant
$crmSp = az ad sp show --id "00000007-0000-0000-c000-000000000000" --query "id" -o tsv

# List available permission scopes to find the user_impersonation GUID
az ad sp show --id "00000007-0000-0000-c000-000000000000" --query "oauth2PermissionScopes[?value=='user_impersonation'].{id:id, value:value}" -o table

# Add the permission (use the GUID from the previous command)
az ad app permission add --id <YOUR_APP_ID> --api "00000007-0000-0000-c000-000000000000" --api-permissions "<user_impersonation_GUID>=Scope"

# Grant admin consent
az ad app permission admin-consent --id <YOUR_APP_ID>
```

> **Common error:** `az ad app permission add --api-permissions user_impersonation=Scope` fails because `--api-permissions` requires the permission's GUID, not its name.

### Step 6: Verify Configuration

After setup, verify:

- **Redirect URIs** are under **Web** (not SPA)
- **ID tokens** is checked under Implicit grant
- **Dynamics CRM** > `user_impersonation` permission is added
- The app name starts with `Portals-` (confirming it's the portal's app, not a custom one)

---

## Finding Tenant ID and Client ID

If the user doesn't know these values:

**Tenant ID:**

- Azure Portal > Azure Active Directory > Overview > **Tenant ID**
- Or from the Power Pages site URL: the Azure AD associated with the Power Platform environment

**Client ID:**

- Azure Portal > App registrations > Select the `Portals-{SiteName}` app > Overview > **Application (client) ID**

**Power Pages Site URL:**

- Power Platform admin center > Environments > Select environment > Resources > Power Pages sites
- Or run `pac pages list` to see configured sites
