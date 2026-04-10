# Deep Links: Code Apps ↔ Model-Driven Apps

## Contents

- [Key Concepts](#key-concepts)
- [1. Client-Side Routing with react-router-dom](#1-client-side-routing-with-react-router-dom)
- [2. Reading Query Params and Navigating on Load](#2-reading-query-params-and-navigating-on-load)
- [3. Code App Player URL Format](#3-code-app-player-url-format)
- [4. Opening the Code App from a Model-Driven App](#4-opening-the-code-app-from-a-model-driven-app)
- [5. Limitations and Workarounds](#5-limitations-and-workarounds)
- [Summary](#summary)
How to implement deep linking into a Code App (passing record context via URL)
and how to launch that deep link from a Model-Driven App form.

Source: Diana Birkelbach — <https://dianabirkelbach.wordpress.com/2026/02/28/how-to-make-deep-links-with-code-apps-and-call-them-from-model-driven-apps/>

---

## Key Concepts

- Code Apps run **inside an iframe** hosted by the Power Apps player.
  You cannot append path segments (e.g. `/projects/<id>`) to the player URL — they
  never reach the iframe. **Use query string parameters instead.**
- The SDK exposes query params via `(await getContext()).app.queryParams`.
- Use `HashRouter` from `react-router-dom` for client-side routing inside the
  iframe. `BrowserRouter` won't work because the web server is not configurable.
- Append `hideNavBar=true` to the player URL to hide the Power Apps header chrome
  (useful when embedding in an iframe or sharing a clean link).

---

## 1. Client-Side Routing with react-router-dom

Install:

```bash
npm i react-router-dom
```

### App.tsx — Route definitions

```tsx
import { HashRouter, Route, Routes } from "react-router-dom";
import { WelcomePage } from "./components/WelcomePage";
import React, { Suspense } from "react";
import { Spinner } from "@fluentui/react-components";

const ProjectViewLazy = React.lazy(
  () => import("./components/ProjectView")
);

export default function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <HashRouter>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/projects/:id" element={<ProjectViewLazy />} />
        </Routes>
      </HashRouter>
    </Suspense>
  );
}
```

**Why `HashRouter`?** It uses the URL hash (`#`) to simulate navigation without
server requests. Code Apps cannot configure the host web server, so hash-based
routing is the only reliable option.

---

## 2. Reading Query Params and Navigating on Load

When the Code App opens, check for a query-string parameter and redirect to the
correct internal route using `useNavigate()`.

### WelcomePage.tsx — auto-redirect on deep link

```tsx
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getContext } from "@microsoft/power-apps/app";

export function WelcomePage() {
  const navigate = useNavigate();

  useEffect(() => {
    const checkDeepLink = async () => {
      try {
        const ctx = await getContext();
        const queryParams = ctx.app.queryParams;
        // Support multiple param names for flexibility
        const projectId = queryParams["projectId"] ?? queryParams["id"];
        if (projectId) {
          navigate(`/projects/${projectId}`);
        }
      } catch (error) {
        console.error("Error reading deep link params:", error);
      }
    };
    checkDeepLink();
  }, [navigate]);

  return <div>{/* default welcome content */}</div>;
}
```

### ProjectView.tsx — reading the route param

```tsx
import { useParams } from "react-router-dom";

export default function ProjectView() {
  const { id } = useParams<{ id: string }>();
  // Use `id` to fetch the record and render the view
  return <div>Project: {id}</div>;
}
```

---

## 3. Code App Player URL Format

```text
https://apps.powerapps.com/play/e/<environmentId>/app/<appId>
```

### With a deep-link query param

```text
https://apps.powerapps.com/play/e/<environmentId>/app/<appId>?projectId=<recordId>
```

### Hiding the Power Apps header

Append `hideNavBar=true` to suppress the Power Apps navigation chrome:

```text
https://apps.powerapps.com/play/e/<environmentId>/app/<appId>?projectId=<recordId>&hideNavBar=true
```

> **Docs reference:** <https://learn.microsoft.com/power-apps/developer/code-apps/system-limits-configuration>

---

## 4. Opening the Code App from a Model-Driven App

### Getting the required IDs

```typescript
// In an MDA form script or ribbon command handler:

// Record ID — from the form context
const projectId = formContext.data.entity.getId().replace(/[{}]/g, "");

// App ID — fixed per Code App (find in Maker Portal → Apps → Details)
const APP_ID = "f68faa2a-bda1-4a43-9136-37eb9c05c38a";

// Environment ID — two options:

// Option A (recommended): Use an environment variable
//   Store the environment ID in a Dataverse environment variable and read it
//   via Xrm.WebApi in your script. This is portable across environments.

// Option B (quick but unsupported): Read from globalContext
const globalContext = Xrm.Utility.getGlobalContext();
const environmentId = (globalContext.organizationSettings as any)
  .bapEnvironmentId as string;
```

### Building the URL

```typescript
const url =
  `https://apps.powerapps.com/play/e/${environmentId}/app/${APP_ID}` +
  `?projectId=${projectId}&hideNavBar=true`;
```

### Option A — Open in a new browser window

```typescript
Xrm.Navigation.openUrl(url);
```

This opens the Code App in a new tab. The user leaves the MDA context.

### Option B — Open in an iframe on the MDA form

Add an iframe control to the MDA form and set its `src` to the Code App URL.
This keeps the user inside the MDA, but requires a **Content Security Policy**
change.

**CSP configuration (required for iframe embedding):**

1. Go to **Power Platform Admin Center → Environment → Settings → Privacy + Security**.
2. Under **Content security policy**, open the **Apps** tab.
3. Deselect **"Use default frame-ancestors"**.
4. Add the URL of your Model-Driven App (e.g. `https://yourorg.crm.dynamics.com`).

> **Docs:** <https://learn.microsoft.com/power-apps/developer/code-apps/how-to/content-security-policy>
>
> **GitHub issue (community discussion):** <https://github.com/microsoft/PowerAppsCodeApps/issues/199>

Without this CSP change, the iframe will be blocked by
`X-Frame-Options: DENY` from the `powerplatformusercontent.com` domain.

---

## 5. Limitations and Workarounds

| Limitation | Detail |
|---|---|
| Path-based deep links don't work | `/projects/<id>` appended to the player URL produces a blank page. Use query string params. |
| No `Xrm.Navigation.navigateTo` support | Code Apps cannot be opened via `navigateTo({ pageType: "custom" })`. Only Custom Pages support that. |
| No Side Pane support | Code Apps cannot be loaded into the MDA side pane. |
| iframe requires CSP change | See CSP configuration above. |
| `hideNavBar` only hides the header | It does not affect the Code App's own internal navigation. |
| `bapEnvironmentId` is unsupported | `organizationSettings.bapEnvironmentId` works but is not officially documented. Prefer environment variables for production. |

---

## Summary

1. Use `react-router-dom` with `HashRouter` for internal Code App routing.
2. Deep-link via query string params (`?projectId=<id>`), not URL path segments.
3. Read params with `(await getContext()).app.queryParams` and navigate programmatically.
4. From MDA, build the player URL and open via `Xrm.Navigation.openUrl()` or iframe.
5. Append `hideNavBar=true` to hide the Power Apps header chrome.
6. For iframe embedding, configure CSP in the Admin Center.
