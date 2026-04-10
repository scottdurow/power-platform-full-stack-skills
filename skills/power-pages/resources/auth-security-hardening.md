# Power Pages Authentication — Method Selection & Security Hardening

This resource covers **which authentication method to choose** and **how to harden it
for production**. For implementation code (auth service, hooks, components), see
`auth-authentication-reference.md` and `auth-setup.md`.

---

## Authentication Methods Overview

Power Pages supports five authentication approaches. Every authenticated user becomes
a Dataverse contact record with web roles controlling access.

| Method | Protocol | Best For | Enterprise MFA | Tokens in Browser | Recommended |
|---|---|---|---|---|---|
| **Local Auth** (ASP.NET Identity) | Built-in | Demos, dev only | Email OTP only | Cookie only | Deprecated — migrate away |
| **OpenID Connect** (OIDC) | OAuth 2.0 + OIDC | Customer portals (B2C) | Yes (Conditional Access) | Yes (implicit default!) | Yes (with hardening) |
| **SAML 2.0** | XML-based federation | Enterprise/partner (B2B) | Yes (Conditional Access) | No (POST binding) | Yes — lowest risk |
| **OAuth 2.0 Social** | OAuth 2.0 | Consumer communities | None | Code in URL | Consumer only |
| **Open Registration** | N/A (provisioning mode) | Controlled onboarding | N/A | N/A | Invitation codes only |

## Method Selection Decision Guide

**Enterprise or partner portals (B2B):**
→ Use **SAML 2.0** with Microsoft Entra ID or AD FS. Enable Conditional Access and MFA
at the IdP. SAML is the lowest-risk option — no tokens in URLs, signed assertions,
mature SLO support.

**External customer portals (B2C):**
→ Use **OIDC** with Azure AD B2C or Microsoft Entra External ID. Override the implicit
grant default (see hardening below). Configure B2C policies for MFA and password complexity.

**Regulated industries (banking, healthcare, finance):**
→ Use **SAML 2.0** as the primary protocol. Document the PKCE absence as a residual risk
for any OIDC deployment. Disable local auth, social login, and open registration entirely.

**Public community or consumer portals:**
→ **Social login** (OAuth 2.0) is acceptable if the portal holds no sensitive data. Use
invitation-code registration. Enable CAPTCHA.

**Internal development or demos:**
→ **Local auth** is acceptable for non-production only. Never set `IsDemoMode = True` on
any environment connected to real data.

---

## Security Hardening Checklist

These apply to **every** Power Pages deployment regardless of authentication method.

### 1. Enforce HTTPS for Session Cookies

| Setting | Default | Required |
|---|---|---|
| `Authentication/ApplicationCookie/CookieSecure` | `SameAsRequest` | **`Always`** |

The default allows session cookies over HTTP on misconfigured infrastructure.

### 2. Disable Local Authentication for Production

| Setting | Default | Required |
|---|---|---|
| `Authentication/Registration/LocalLoginEnabled` | `True` | **`False`** (unless explicitly needed) |

Microsoft recommends migrating to Azure AD B2C. If local auth must stay, enforce:

- `TwoFactorEnabled = True`
- `RequireDigit = True`
- `RequireUppercase = True`
- `ResetPasswordRequiresConfirmedEmail = True`
- `MaxFailedAccessAttemptsBeforeLockout` ≤ 3

### 3. Override OIDC Implicit Grant Default (CRITICAL)

Power Pages defaults to `response_type = code id_token` (implicit/hybrid flow). This is
**deprecated under RFC 9700** — tokens are exposed in the browser URL and history.

| Setting | Default | Required |
|---|---|---|
| `response_type` | `code id_token` | **`code`** |
| `response_mode` | `form_post` | **`query`** (when using code flow) |

**Known platform limitation:** PKCE is not supported in Power Pages OIDC as of 2026.
Document this as a residual risk in security reviews.

### 4. Validate OIDC Audience and Issuer

Both are **off by default** — Power Pages will accept tokens from other apps or tenants.

| Setting | Default | Required |
|---|---|---|
| `ValidateAudience` | Off | **Enable** — explicit audience list |
| `ValidateIssuers` | Off | **Enable** — scoped issuer, no wildcards |
| Issuer filter | `https://sts.windows.net/*/` | **Replace `*` with your tenant ID** |

### 5. Disable Open Registration for Non-Public Portals

| Setting | Default | Required |
|---|---|---|
| `Authentication/Registration/OpenRegistrationEnabled` | `True` | **`False`** for enterprise |
| `Authentication/Registration/InvitationEnabled` | `True` | Acceptable for controlled onboarding |
| `Authentication/Registration/CaptchaEnabled` | `False` | **`True`** if any self-registration is permitted |

With open registration enabled, any internet user can create a Dataverse contact record
and potentially gain portal access if web roles are misconfigured.

### 6. Audit Claims Mapping

Review every registration and login claims mapping. Ensure no sensitive Dataverse contact
fields (account numbers, role attributes, financial data) are writable from external
token claims. A compromised IdP or misconfigured claims mapping can overwrite critical data.

### 7. Never Enable Demo Mode in Production

| Setting | Default | Required |
|---|---|---|
| `Authentication/Registration/IsDemoMode` | `False` | **Must be `False` in ALL non-demo environments** |

`IsDemoMode = True` exposes OTP codes and password reset tokens directly in the browser UI.
Verify this setting in every environment including staging.

### 8. Configure and Test Single Logout (SLO)

Enable federated sign-out for OIDC and SAML 2.0. Test that signing out of the portal also
terminates the IdP session — especially important for shared workstations.

| Setting | Action |
|---|---|
| External logout (OIDC) | **Enable** |
| SLO endpoint (SAML) | **Configure and test** |

### 9. Avoid Social Providers for Enterprise or Regulated Portals

Social login (Google, Facebook, LinkedIn, Twitter/X) provides:

- No enterprise MFA enforcement
- No group/role claims for automatic web role assignment
- No compliance guarantees for regulated industries

Reserve social login for low-sensitivity consumer-facing portals only.

### 10. Manage Duplicate Contact Records Proactively

Every authenticated user must have a **unique email** in Dataverse. If two contact records
share the same email — including deactivated records — **neither account can authenticate**.

This is a known denial-of-service vector: an attacker who pre-registers an email address
can block the legitimate user from ever signing in.

**Mitigation:** Implement a CRM data quality process to detect and merge duplicate contacts.

---

## SAML 2.0 Configuration Reference

For enterprise/partner portals using SAML 2.0:

| Setting | Recommendation |
|---|---|
| Signing certificate | Use a valid, non-expired X.509 certificate |
| `WantAssertionsSigned` | `True` — require signed assertions, not just signed envelope |
| `ValidateAudience` | `True` — SP entityID must match exactly |
| `ValidateIssuer` | `True` — IdP entityID must match, no wildcards |
| SLO endpoint | Configure and test federated sign-out |
| Clock skew tolerance | ≤ 5 minutes |
| Attribute mapping | Map groups/roles claims to web roles |

**Key security notes:**

- Contact mapping by email is on by default — if the IdP can issue arbitrary email
  attributes, an attacker could hijack existing contact records
- SLO is not enforced by default — users may remain authenticated at the IdP after
  signing out of the portal

---

## Cross-References

- `auth-authentication-reference.md` — Entra ID auth service implementation (login/logout, hooks, components)
- `auth-authorization-reference.md` — Role-based authorization utilities
- `auth-setup.md` — 8-phase auth setup workflow
- `auth-azure-ad-app-setup.md` — Azure AD app registration for local dev
- `auth-create-webroles.md` — Web role creation and configuration
- `data-connecting-localhost.md` — Local development auth (Bearer token pattern)
