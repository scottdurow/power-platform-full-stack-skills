# Embedding Code Apps Within Model-Driven Applications

## Contents

- [Selecting an Approach](#selecting-an-approach)
- [Available Strategies](#available-strategies)
- [Canvas-Based Custom Pages](#canvas-based-custom-pages)
- [Embedded Web Resources](#embedded-web-resources)
- [HTML Dashboard Pages](#html-dashboard-pages)
- [Navigation Patterns](#navigation-patterns)
- [Inline Embedding Constraints](#inline-embedding-constraints)
This reference covers every supported technique for surfacing custom
functionality—including Code Apps—inside a Model-Driven App (MDA) shell.

---

## Selecting an Approach

Before diving into implementation, the following numbered flowchart helps
identify the most appropriate strategy.

1. **Is the UI required inside the MDA navigation pane?**
   - **Yes** → proceed to step 2.
   - **No** → proceed to step 4.
2. **Does the scenario demand rich Canvas-style controls (galleries, connectors)?**
   - **Yes** → use a **Canvas-Based Custom Page** (see §Canvas-Based Custom Pages).
   - **No** → proceed to step 3.
3. **Is a plain HTML/JS surface sufficient?**
   - **Yes** → deploy an **Embedded Web Resource** (HTML/JS; bundle React apps with `vite-plugin-singlefile`).
   - **No** → re-evaluate requirements; custom pages or web resources cover most in-navigation needs.
4. **Is a full standalone application experience needed?**
   - **Yes** → deploy a **Code App** (`pac code push`).
     - To launch from within an MDA, consult `resources/deep-links-mda.md`.
   - **No** → proceed to step 5.
5. **Should the Code App appear inside an MDA form (iframe)?**
   - **Yes, and CSP rules can be modified** → embed via iframe using a deep-link URL with `hideNavBar=true`.
   - **No, or CSP changes are not permitted** → use a URL SubArea or `Xrm.Navigation.openUrl` to open the app in a new window.

---

## Available Strategies

| Strategy | Complexity | Recommended For |
|---|---|---|
| Canvas-Based Custom Page | Medium | Rich Canvas-style controls and connector integration embedded directly in MDA navigation |
| Embedded Web Resource (SubArea) | Low | Lightweight HTML/JS pages or bundled React apps as MDA navigation items |
| HTML Dashboard (Web Resource) | Medium | KPI panels and data-visualization screens using charting libraries |
| Standalone Code App | High | Full custom application experiences; can be iframed into MDA with CSP configuration |
| URL SubArea / Deep Link | Low | Linking to external URLs or Code App player URLs from within MDA navigation |

> **Note on inline embedding:** Canvas-Based Custom Pages and Web Resource SubAreas render
> directly inside the MDA chrome. Standalone Code Apps do **not** render inline by default;
> they require Content Security Policy adjustments to load inside an iframe, or they open
> in a separate browser tab.

---

## Canvas-Based Custom Pages

Canvas-style pages execute within the MDA runtime and are exposed through the
sitemap as dedicated navigation items. They are authored in the Maker Portal
as Canvas app components and then referenced by the MDA sitemap.

**Sitemap declaration:**

```xml
<SubArea Id="custompage1" PageType="custom"
         Url="/main.aspx?pagetype=custom&name=prj_taskboard"
         Title="Task Board" />
```

---

## Embedded Web Resources

An HTML web resource is registered in Dataverse and then surfaced as a
navigation SubArea. The `$webresource:` prefix instructs the sitemap loader
to resolve the resource from the solution's web-resource store instead of
fetching an external URL.

**Sitemap declaration:**

```xml
<SubArea Id="taskdash"
         Url="$webresource:prj_/html/taskdashboard.html"
         Title="Task Dashboard" />
```

### Accessing Dataverse Data From a Web Resource

Because an HTML web resource runs inside the MDA iframe hierarchy, the
parent window's `Xrm` object is available for data operations.

```javascript
// Obtain the Xrm handle from the parent MDA frame
const Xrm = parent.Xrm;

// Retrieve the first 10 task records
const results = await Xrm.WebApi.retrieveMultipleRecords(
    "prj_task",
    "?$select=prj_taskname,prj_estimatedhours&$top=10"
);
```

---

## HTML Dashboard Pages

Charting libraries such as Chart.js or D3.js can be bundled into an HTML
web resource to produce rich dashboard experiences. The general pattern is:

1. Create an HTML web resource that references the charting library.
2. Retrieve data through `parent.Xrm.WebApi` within the embedded iframe.
3. Render charts and summary cards.
4. Register the page as a SubArea using the `$webresource:` prefix.

**Example — Service Tickets dashboard structure:**

```html
<!DOCTYPE html>
<html>
<head>
    <script src="../../prj_/lib/chart.min.js"></script>
</head>
<body>
    <div id="metrics-container">
        <div class="metric-card" id="openTickets"></div>
        <div class="metric-card" id="avgResolutionTime"></div>
    </div>
    <canvas id="ticketTrendChart"></canvas>
    <script src="../../prj_/js/serviceTicketDashboard.js"></script>
</body>
</html>
```

---

## Navigation Patterns

All programmatic navigation techniques, deep linking, and URL SubAreas are
consolidated here for easy reference.

### Programmatic — Open a Web Resource

```javascript
// Triggered from a form script or ribbon command
Xrm.Navigation.openWebResource("prj_/html/report.html", {
    width: 800,
    height: 600,
    openInNewWindow: true
});
```

### Programmatic — Open a Custom Page

```javascript
Xrm.Navigation.navigateTo(
    { pageType: "custom", name: "prj_taskboard" },
    { target: 2, width: { value: 80, unit: "%" }, height: { value: 80, unit: "%" } }
);
```

### Programmatic — Open an Entity Record

```javascript
Xrm.Navigation.navigateTo(
    { pageType: "entityrecord", entityName: "prj_task", entityId: "{record-guid}" },
    { target: 1 } // 1 = inline, 2 = dialog
);
```

### URL SubAreas and Deep Links

External URLs can be registered as sitemap navigation items. Because the URL
is loaded inside an iframe within the MDA shell, the following considerations
apply:

- The target site must permit iframe embedding (must **not** send `X-Frame-Options: DENY`).
- Authentication is not passed through automatically; the external application must manage its own auth flow.
- Contextual parameters can be injected via URL tokens: `Url="https://app.contoso.com?env={!environmentId}"`.

```xml
<SubArea Id="external" Url="https://tickets.contoso.com/overview"
         Title="Service Ticket Portal" />
```

#### Deep Linking Into Code Apps

Code Apps accept query-string parameters for deep linking; values are readable
inside the application through the SDK. The companion document
**`resources/deep-links-mda.md`** provides a comprehensive walkthrough covering:

- Client-side routing with `react-router-dom` and `HashRouter`
- Reading query parameters via `(await getContext()).app.queryParams`
- Suppressing the Power Apps header chrome with `hideNavBar=true`
- Launching from MDA via `Xrm.Navigation.openUrl()` or an iframe
- Content Security Policy configuration for iframe embedding

**Code App player URL template:**

```text
https://apps.powerapps.com/play/e/<envId>/app/<appId>?taskId=<recordId>&hideNavBar=true
```

---

## Inline Embedding Constraints

Code Apps are distinct from Custom Pages and therefore **cannot** be loaded
through the Canvas custom-page mechanism or the MDA side pane.

The following attempts will fail:

1. **`pagetype=custom&name=...` targeting a Code App** — the platform returns
   *"Page does not exist in this app"* (error code 2147873362).
   Calling `AddAppComponents` with `canvasapp` type yields a 404 response.

2. **Placing the Power Apps player URL directly in the sitemap** — the MDA
   opens the player in a new browser tab rather than rendering it inline,
   causing the user to leave the MDA context.

3. **Iframe on an MDA form** — this approach **does** work, provided Content
   Security Policy headers are adjusted. By default the
   `powerplatformusercontent.com` domain sends `X-Frame-Options: DENY`.
   To permit iframe embedding:
   - Navigate to **Power Platform Admin Center → Environment → Settings → Privacy + Security**.
   - Under **Content security policy → Apps**, deselect **"Use default frame-ancestors"**.
   - Add the MDA origin (e.g., `https://yourorg.crm.dynamics.com`).
   - Reference: <https://learn.microsoft.com/power-apps/developer/code-apps/how-to/content-security-policy>

For teams that cannot modify CSP rules, the recommended alternative is
the **web-resource deployment path**: use `vite-plugin-singlefile` to produce
a self-contained HTML bundle, then upload it as a Dataverse web resource.
Both deployment models can coexist—a web resource for the in-MDA experience
and a Code App for standalone access.
