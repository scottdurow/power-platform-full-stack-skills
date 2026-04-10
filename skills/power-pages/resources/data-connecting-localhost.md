# Connecting Localhost to Dataverse (Power Pages)

## Contents

- [Core Problem](#core-problem)
- [CRITICAL RULES -- Read These First](#critical-rules----read-these-first)
- [Prerequisites](#prerequisites)
- [Workflow](#workflow)
- [Troubleshooting](#troubleshooting)
- [Local Dev vs Production Differences](#local-dev-vs-production-differences)
- [Sign-In Page in Local Dev (ADAL/OAuth) Mode](#sign-in-page-in-local-dev-adaloauth-mode)
- [Resource Files](#resource-files)
Guide the user through configuring local development authentication so a Power Pages code site
running on `localhost` can call the Dataverse Web API via the Power Pages `/_api/` endpoint.

## Core Problem

In **production**, Power Pages handles authentication automatically via session cookies.
During **local development** (`npm run dev`), the app runs on `localhost` with no Power Pages
session. You need:

1. A **Vite proxy** to forward `/_api/` requests to your Power Pages environment
2. An **authentication mechanism** to get a Bearer token for those requests
3. A **dual-mode component** that uses token auth locally and session auth in production

## CRITICAL RULES -- Read These First

1. **Do NOT use MSAL.js or ADAL.js.** Power Pages bearer auth requires `id_token`s with a **v1 issuer** format (`https://sts.windows.net/{tenantId}/`). MSAL.js always uses v2 endpoints that produce a v2 issuer format (`https://login.microsoftonline.com/{tenantId}/v2.0`) — Power Pages rejects these tokens. ADAL.js is deprecated. Use the **raw v1 OAuth2 implicit grant flow** (direct redirect to `/oauth2/authorize`). See Step 5 for the implementation.

2. **The Power Pages site MUST be set to Public visibility.** Private sites return 302 redirects for all requests instead of processing Bearer tokens. Bearer auth does not work on Private sites. Site visibility can only be changed in the Power Pages admin center UI (not via API or CLI). If the site is Private, the Vite proxy will accumulate redirect headers until it hits HTTP 431 (Request Header Fields Too Large).

3. **Bearer authentication must be enabled** on the Power Pages site via site settings before local auth will work.

4. **Never commit `.env.development` to source control.** Add it to `.gitignore`. It contains tenant and client IDs.

5. **The `/_api/` prefix is required.** All Dataverse Web API calls through Power Pages use `/_api/{entity_plural_name}`. Do not use `/api/data/v9.2/` — that's the direct Dataverse endpoint, not the Power Pages proxy.

6. **Anti-forgery tokens work differently locally.** In production, fetch the `__RequestVerificationToken` from `/_layout/tokenhtml` for all mutation requests. **Do NOT use `window.shell.getTokenDeferred()`** — it is deprecated. During local dev with Bearer auth, this token is not needed — the Bearer token handles authentication.

7. **Use the portal's OWN Azure AD app — do NOT create a new one.** Power Pages creates an Azure AD app named `Portals-{SiteName}` during site provisioning. You must use this app for local dev auth. See Step 1.

8. **Redirect URIs must use the "Web" platform, NOT "SPA".** The v1 implicit grant flow requires redirect URIs registered under the **Web** platform with **ID tokens** enabled. SPA platform URIs use PKCE/auth-code flow which produces v2 tokens.

9. **Studio sync can revert Dataverse changes.** If the user edits site settings or table permissions directly in Dataverse (e.g., via the Web API or Power Apps), syncing the code site in Power Pages Studio may overwrite those changes with the Studio's cached version. Always make configuration changes through the code site YAML files in `.powerpages-site/` and redeploy.

---

## Prerequisites

Before starting this workflow:

1. **The Power Pages site must be activated** (provisioned with a live URL). Run `/power-pages:activate-site` first if not done.
2. **The site must be set to Public visibility.** Check in Power Pages admin center > Site Details. Private sites reject Bearer tokens with 302 redirects. This can ONLY be changed in the admin center UI — not via API or CLI.
3. **Azure CLI must be installed** (`az --version`) — used to look up the portal's Azure AD app.
4. **The user must know their Power Pages site URL** (e.g., `https://your-site.powerappsportals.com`).

## Workflow

### Step 1 -- Configure the Portal's Azure AD App

**CRITICAL: Do NOT create a new app registration.** Power Pages creates its own Azure AD app named `Portals-{SiteName}` during site provisioning. You must use this app.

1. **Find the portal app:**

   ```powershell
   az ad app list --display-name "Portals-" --query "[].{name:displayName, appId:appId}" -o table
   ```

   Look for the app matching the site name (e.g., `Portals-Contoso Portal`). If multiple apps exist, match by site name.

2. **Add localhost redirect URIs** under the **Web** platform (NOT SPA):
   - Go to Azure Portal > App registrations > Select the `Portals-{SiteName}` app
   - Go to **Authentication**
   - Under **Web** > Redirect URIs, add:
     - `http://localhost:5173/`
     - `http://localhost:5174/`
   - **Do NOT add these under "Single-page application"** — SPA uses PKCE/auth-code flow which produces v2 tokens that Power Pages rejects.

3. **Enable ID tokens** under Authentication > **Implicit grant and hybrid flows**:
   - Check **ID tokens** (required for v1 implicit grant)
   - Access tokens can remain unchecked

4. **Note the key values:**
   - **Application (client) ID** — from the app Overview page
   - **Directory (tenant) ID** — from the app Overview page (or Azure AD > Overview)

Read `resources/auth-azure-ad-app-setup.md` for detailed step-by-step instructions.

### Step 2 -- Enable Bearer Auth on Power Pages Site

Ask the user to add these **site settings** in the Power Pages admin center:

| Site Setting | Value |
| --- | --- |
| `Authentication/BearerAuthentication/Enabled` | `true` |
| `Authentication/BearerAuthentication/Protocol` | `OpenIdConnect` |
| `Authentication/BearerAuthentication/Provider` | `AzureAD` |

**Pause and wait for user confirmation** before continuing.

### Step 3 -- Create `.env.development`

Create a `.env.development` file in the project root:

```plaintext
# Local development authentication against Dataverse Web API
# This file should NOT be committed to source control

# Set to true to enable token-based auth during local dev
VITE_USE_LOCAL_AUTH=true

# Azure AD Tenant ID (from the Portals-{SiteName} app registration)
VITE_TENANT_ID=<your-tenant-id>

# Azure AD Client/Application ID (from the Portals-{SiteName} app registration)
VITE_CLIENT_ID=<your-client-id>

# Power Pages site URL (the target for API proxy — must be a PUBLIC site)
VITE_SITE_URL=https://your-site.powerappsportals.com
```

Help the user find the Tenant ID and Client ID:

- These are in the `Portals-{SiteName}` Azure AD app registration from Step 1
- The Tenant ID can also be found in Azure Portal > Azure Active Directory > Overview
- The Client ID is the Application (client) ID from the app registration

Ensure `.env.development` is in `.gitignore`.

### Step 4 -- Configure Vite Proxy

Update `vite.config.ts` to proxy `/_api/` requests to the Power Pages environment:

```typescript
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");

  return {
    plugins: [react()],
    server: {
      proxy: {
        "/_api": {
          target: env.VITE_SITE_URL,
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
```

This forwards all `/_api/*` requests from localhost to the Power Pages environment URL.

> **WARNING: Private site = broken proxy.** If the Power Pages site is set to Private visibility, the proxy will receive 302 redirects to the login page for every `/_api/` request. These redirects accumulate `Set-Cookie` headers until the proxy hits HTTP 431 (Request Header Fields Too Large). The site MUST be Public for Bearer auth and the proxy to work. Site visibility can only be changed in the Power Pages admin center UI.

### Step 5 -- Implement v1 Implicit Grant Authentication

Create an auth service that uses the Azure AD **v1 OAuth2 implicit grant** flow. This is a raw redirect-based flow — no MSAL.js dependency.

> **Why not MSAL.js?** MSAL.js (`@azure/msal-browser`) always uses v2 endpoints (`/oauth2/v2.0/authorize`). These produce `id_token`s with a v2 issuer (`https://login.microsoftonline.com/{tenantId}/v2.0`). Power Pages requires a v1 issuer (`https://sts.windows.net/{tenantId}/`). This mismatch causes Power Pages to reject the token silently. Additionally, `loginPopup()` breaks in Playwright browser automation contexts. There is no MSAL configuration that fixes this — v1 endpoints must be used directly.

**No npm dependencies needed.** The v1 implicit grant uses browser redirects and `window.location.hash` parsing.

```typescript
// src/lib/localAuth.ts
// Azure AD v1 OAuth2 implicit flow for local development.
// Power Pages requires id_tokens from v1 endpoints (issuer: https://sts.windows.net/{tenantId}/)
// MSAL.js is NOT compatible — it uses v2 endpoints with a different issuer format.

const clientId = import.meta.env.VITE_CLIENT_ID ?? "";
const tenantId = import.meta.env.VITE_TENANT_ID ?? "";

// v1 endpoints — NOT /oauth2/v2.0/authorize
const AUTHORIZE_URL = `https://login.microsoftonline.com/${tenantId}/oauth2/authorize`;
const LOGOUT_URL = `https://login.microsoftonline.com/${tenantId}/oauth2/logout`;
const REDIRECT_URI = window.location.origin + "/";

// Use OIDC scopes to get an id_token (NOT resource-based scopes)
const SCOPE = "openid profile";

// Storage keys
const TOKEN_KEY = "localAuth_idToken";
const NONCE_KEY = "localAuth_nonce";

/**
 * Decode a JWT payload without verification (client-side only).
 */
function decodeJwtPayload(token: string): Record<string, unknown> {
  const base64 = token.split(".")[1];
  const json = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(json);
}

/**
 * Check if a JWT token is expired (with 60s buffer).
 */
function isTokenExpired(token: string): boolean {
  try {
    const payload = decodeJwtPayload(token);
    const exp = payload.exp as number;
    return Date.now() / 1000 > exp - 60;
  } catch {
    return true;
  }
}

/**
 * Generate a cryptographic nonce for OIDC state validation.
 */
function generateNonce(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Parse the id_token from the URL hash after Azure AD redirect.
 * Runs on every page load — if hash contains id_token, extract and store it.
 */
function handleAuthRedirect(): void {
  const hash = window.location.hash;
  if (!hash || !hash.includes("id_token=")) return;

  const params = new URLSearchParams(hash.substring(1));
  const idToken = params.get("id_token");

  if (!idToken) return;

  // IMPORTANT: Azure AD v1 returns the nonce INSIDE the JWT id_token payload,
  // NOT as a separate URL hash parameter. Decode the JWT to validate it.
  const payload = decodeJwtPayload(idToken);
  const returnedNonce = (payload.nonce as string) ?? "";

  // Verify nonce matches what we sent
  const expectedNonce = sessionStorage.getItem(NONCE_KEY);
  if (expectedNonce && returnedNonce !== expectedNonce) {
    console.error("Nonce mismatch — possible replay attack. Ignoring token.");
    return;
  }

  // Store token and clean up
  sessionStorage.setItem(TOKEN_KEY, idToken);
  sessionStorage.removeItem(NONCE_KEY);

  // Remove hash from URL without reload
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

// Run immediately on module import to capture tokens from redirects
handleAuthRedirect();

/**
 * Get the current id_token from session storage.
 * Returns empty string if no valid token exists.
 */
export function getIdToken(): string {
  const token = sessionStorage.getItem(TOKEN_KEY) ?? "";
  if (token && isTokenExpired(token)) {
    sessionStorage.removeItem(TOKEN_KEY);
    return "";
  }
  return token;
}

/**
 * Redirect to Azure AD v1 authorize endpoint to get an id_token.
 * This is a full-page redirect — the user will be sent to login.microsoftonline.com
 * and redirected back with the id_token in the URL hash.
 */
export function localAuthLogin(): void {
  const nonce = generateNonce();
  sessionStorage.setItem(NONCE_KEY, nonce);

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "id_token",
    redirect_uri: REDIRECT_URI,
    scope: SCOPE,
    nonce,
    response_mode: "fragment",
  });

  window.location.href = `${AUTHORIZE_URL}?${params.toString()}`;
}

/**
 * Redirect to Azure AD v1 logout endpoint.
 */
export function localAuthLogout(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(NONCE_KEY);
  window.location.href = `${LOGOUT_URL}?post_logout_redirect_uri=${encodeURIComponent(REDIRECT_URI)}`;
}

/**
 * Check if the user has a valid (non-expired) id_token.
 */
export function isLocalAuthAuthenticated(): boolean {
  return getIdToken() !== "";
}
```

### Step 6 -- Create Dual-Mode Auth Headers

Create a utility that adds auth headers conditionally:

```typescript
// src/lib/apiHeaders.ts
import { getIdToken } from "./localAuth";

const isLocalDev = import.meta.env.DEV && import.meta.env.VITE_USE_LOCAL_AUTH === "true";

export const createApiHeaders = async (
  additionalHeaders?: HeadersInit
): Promise<HeadersInit> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(additionalHeaders as Record<string, string>),
  };

  if (isLocalDev) {
    // Local dev: use Bearer id_token from v1 implicit grant
    const token = getIdToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }
  // Production: Power Pages handles auth via session cookies — no header needed

  return headers;
};
```

> **Note:** `getIdToken()` is synchronous (reads from `sessionStorage`). No `await` needed, but the function signature remains `async` to stay compatible with production code that may need async token retrieval.

### Step 7 -- Create Dual-Mode Auth Button (Optional)

A UI component that shows login/logout for local dev and leverages Power Pages session in production:

```typescript
// src/components/AuthButton.tsx
import { localAuthLogin, localAuthLogout, getIdToken, isLocalAuthAuthenticated } from "../lib/localAuth";
import { useEffect, useState } from "react";

const isLocalDev = import.meta.env.DEV && import.meta.env.VITE_USE_LOCAL_AUTH === "true";

export function AuthButton() {
  const [authenticated, setAuthenticated] = useState(isLocalAuthAuthenticated());

  useEffect(() => {
    setAuthenticated(isLocalAuthAuthenticated());
  }, []);

  if (isLocalDev) {
    // v1 implicit grant auth mode for local development
    return (
      <div>
        <span style={{ fontSize: "0.7em", background: "#2563eb", color: "white", padding: "2px 6px", borderRadius: 4 }}>
          Local Dev Auth
        </span>
        {authenticated ? (
          <span>
            Authenticated{" "}
            <button onClick={() => localAuthLogout()}>Logout</button>
          </span>
        ) : (
          <button onClick={() => localAuthLogin()}>Login</button>
        )}
      </div>
    );
  }

  // Production: Power Pages session auth
  const ppUser = (window as any)["Microsoft"]?.Dynamic365?.Portal?.User;
  const ppName = ppUser ? `${ppUser.firstName} ${ppUser.lastName}` : "";

  return (
    <div>
      {ppName ? (
        <span>
          {ppName}{" "}
          <a href="/Account/Login/LogOff?returnUrl=%2F">Logout</a>
        </span>
      ) : (
        <a href="/Account/Login">Login</a>
      )}
    </div>
  );
}
```

### Step 8 -- Verify and Test

1. Start the dev server: `npm run dev`
2. Open `http://localhost:5173` (or your configured port)
3. Click the Login button — browser will redirect to Azure AD login page (full-page redirect, not popup)
4. After login, Azure AD redirects back to localhost with `id_token` in the URL hash
5. The `handleAuthRedirect()` function automatically captures and stores the token
6. Try navigating to a page that calls `/_api/`
7. Verify the proxy forwards requests to your Power Pages environment
8. Check browser DevTools Network tab: requests to `/_api/` should include `Authorization: Bearer ...`

---

## Troubleshooting

| Issue | Solution |
| --- | --- |
| CORS errors in browser console | Verify `changeOrigin: true` in Vite proxy config |
| 401 Unauthorized from `/_api/` | Check Bearer auth site settings are enabled; verify token has v1 issuer |
| 302 redirects from `/_api/` instead of data | **Site is Private.** Change to Public in Power Pages admin center (UI only) |
| HTTP 431 (Request Header Fields Too Large) | Caused by redirect header accumulation from Private site. Make site Public |
| Token rejected silently (200 but no data) | Check token issuer — must be `https://sts.windows.net/{tenantId}/`, NOT `https://login.microsoftonline.com/{tenantId}/v2.0` |
| `loginPopup()` errors in Playwright | You are using MSAL.js. Switch to v1 implicit grant (this guide). MSAL popup is incompatible with Playwright/headless browsers |
| Token expired mid-session | Click Login again — v1 implicit grant requires a fresh redirect to renew |
| `/_api/` returns HTML (login page) | Site may not be Public, or Bearer auth is not enabled |
| Different port than expected | Add the actual port's redirect URI to the portal's Azure AD app under **Web** platform |
| Studio sync reverted my changes | Make configuration changes through `.powerpages-site/` YAML files and redeploy, not directly in Dataverse |

## Local Dev vs Production Differences

| Aspect | Local Dev | Production |
| --- | --- | --- |
| Authentication | Bearer id_token (v1 implicit grant) | Session cookies (automatic) |
| Anti-forgery token | Not needed | Required for POST/PATCH/DELETE |
| API endpoint | `/_api/` via Vite proxy | `/_api/` direct |
| Auth library | None (raw v1 redirect) | None (Power Pages handles it) |
| Token type | `id_token` (OIDC) | Session cookie |

With the correct proxy configuration (targeting the Power Pages site URL, not Dataverse directly), the `/_api/` endpoint behavior is nearly identical between local dev and production. The only difference is the authentication mechanism.

---

## Sign-In Page in Local Dev (ADAL/OAuth) Mode

When `VITE_USE_LOCAL_AUTH=true`, the sign-in page MUST NOT show a username/password form.
The local dev auth uses Azure AD v1 OAuth implicit flow — credentials are entered at
`login.microsoftonline.com`, not in the app.

**Correct behavior:** Show a sign-in page that mirrors the standard Power Pages Entra ID
login experience:

- Heading: "Sign in with an external account"
- Horizontal divider
- A dark "Microsoft Entra ID" button that triggers `localAuthLogin()`
- No email or password fields

**Contact resolution:** After OAuth redirect, the user's contact record is resolved via
self-scoped entity permissions on the `contacts` table. The `/_api/contacts` endpoint
with Self scope returns only the authenticated user's contact, matched by email address.
This populates `displayName`, `email`, and `phone` from the Dataverse contact record
rather than just JWT claims (`upn`/`name`). Falls back to JWT claims if the contact
fetch fails.

```typescript
// In useAuth.ts — after confirming isLocalAuthAuthenticated():
const contactResp = await fetch(
  '/_api/contacts?$select=fullname,emailaddress1,telephone1&$top=1',
  { headers: createApiHeaders() },
);
if (contactResp.ok) {
  const records = (await contactResp.json()).value;
  if (records.length > 0) {
    // Use Dataverse contact record for user profile
    user = {
      displayName: records[0].fullname,
      email: records[0].emailaddress1,
      phone: records[0].telephone1 ?? '',
    };
  }
}
```

**Prerequisite:** Contact table must have Self-scoped entity permissions with Read access
for the Authenticated Users web role.

---

## Resource Files

| Resource | Description |
| --- | --- |
| `resources/auth-azure-ad-app-setup.md` | Azure AD app configuration steps for the portal's own app |
