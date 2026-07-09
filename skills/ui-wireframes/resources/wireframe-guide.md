# Wireframe Guide — HTML Conventions & Templates

## Contents

- [File Structure](#file-structure)
- [CSS Boilerplate](#css-boilerplate)
- [Component Patterns](#component-patterns)
- [Conventions Checklist](#conventions-checklist)
- [Validation Checklist](#validation-checklist)
This resource defines the conventions for creating low-fidelity clickable HTML wireframe pages.

## File Structure

All wireframes live under `docs/wireframes/` in a subfolder that indicates the **app type** and **purpose**:

```text
docs/wireframes/
  power-pages/external-portal/
    index.html          ← Home / Dashboard / Landing
    listings.html       ← List view
    listing-detail.html ← Detail/edit view
    ...
  code-apps/admin-app/
    index.html          ← Admin dashboard
    users.html          ← User management
    settings.html       ← Configuration
    ...
```

The subfolder path is `<app-type>/<purpose>` where:

- **`<app-type>`** is the Power Platform app type: `power-pages`, `code-apps`, `genpage`, or `model-driven`
- **`<purpose>`** is a short kebab-case label for what the app does: `external-portal`, `admin-app`, `staff-dashboard`, `volunteer-hub`, etc.

All `<a href>` links between pages within the same app use relative paths (just the filename). Cross-app links use relative paths with `../` prefixes.

> **Why subfolders?** Projects often have multiple apps (e.g., a public Power Pages portal + an internal Code Apps admin tool). Flat `docs/wireframes/` causes filename collisions and makes it impossible to tell which app a screen belongs to.

### File Naming Rules

- Use `kebab-case` for all file names: `request-detail.html`, not `requestDetail.html`
- Use `index.html` for the home/landing/dashboard screen
- Name files after the screen they represent, not the route path
- Keep names short — max 3 words hyphenated

---

## CSS Boilerplate

Every wireframe file uses the same inline `<style>` block. No external CSS files.
The goal is **intentionally low fidelity** — gray backgrounds, system fonts, visible borders.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>[Screen Name] — Wireframe</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      background: #f5f5f5;
      color: #333;
      max-width: 960px;
      margin: 0 auto;
      padding: 16px;
    }
    nav {
      background: #e0e0e0;
      padding: 12px 16px;
      margin-bottom: 24px;
      border: 1px solid #ccc;
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
    }
    nav a {
      color: #0066cc;
      text-decoration: none;
      font-weight: bold;
    }
    nav a:hover { text-decoration: underline; }
    nav a.current {
      color: #333;
      text-decoration: none;
      cursor: default;
      border-bottom: 2px solid #333;
    }
    .role-badge {
      background: #fff3cd;
      border: 1px solid #ffc107;
      padding: 4px 12px;
      margin-bottom: 16px;
      font-size: 0.85em;
      font-weight: bold;
      display: inline-block;
    }
    .breadcrumb {
      font-size: 0.85em;
      margin-bottom: 16px;
      color: #666;
    }
    .breadcrumb a { color: #0066cc; }
    h1 {
      font-size: 1.4em;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 2px solid #ccc;
    }
    .placeholder {
      background: #e8e8e8;
      border: 2px dashed #bbb;
      padding: 24px 16px;
      margin-bottom: 16px;
      text-align: center;
      color: #888;
      font-style: italic;
    }
    .actions {
      display: flex;
      gap: 8px;
      margin: 16px 0;
    }
    .actions a {
      display: inline-block;
      padding: 8px 16px;
      border: 1px solid #999;
      background: #fff;
      color: #333;
      text-decoration: none;
      font-size: 0.9em;
    }
    .actions a:hover { background: #eee; }
    .actions a.primary {
      background: #0066cc;
      color: #fff;
      border-color: #0066cc;
    }
    .actions a.danger {
      background: #dc3545;
      color: #fff;
      border-color: #dc3545;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 16px;
    }
    th, td {
      border: 1px solid #ccc;
      padding: 8px 12px;
      text-align: left;
    }
    th { background: #e0e0e0; }
    .form-group {
      margin-bottom: 12px;
    }
    .form-group label {
      display: block;
      font-weight: bold;
      margin-bottom: 4px;
      font-size: 0.9em;
    }
    .form-group .field {
      background: #fff;
      border: 1px solid #ccc;
      padding: 8px;
      width: 100%;
      color: #999;
      font-style: italic;
    }
    .section {
      margin-bottom: 24px;
    }
    .section h2 {
      font-size: 1.1em;
      margin-bottom: 8px;
      color: #555;
    }
  </style>
</head>
<body>
  <!-- NAV BAR — same on every page, mark current page with class="current" -->
  <nav>
    <a href="index.html" class="current">Home</a>
    <a href="requests.html">Requests</a>
    <a href="admin.html">Admin</a>
  </nav>

  <!-- ROLE BADGE — only if this screen is role-restricted -->
  <div class="role-badge">[Role: Admin only]</div>

  <!-- BREADCRUMB — for detail/child pages -->
  <div class="breadcrumb">
    <a href="index.html">Home</a> &gt;
    <a href="requests.html">Requests</a> &gt;
    Request Detail
  </div>

  <h1>[Screen Name]</h1>

  <!-- CONTENT — use placeholders, tables, form groups, and action links -->

</body>
</html>
```

---

## Component Patterns

### List/Table Screen

Use an HTML table with placeholder rows and clickable detail links.

**Every list/table wireframe MUST include:**

1. **Sortable column indicators** — mark sortable columns with `▲▼` in headers
2. **Default sort** — mark the default sort column with `▲` or `▼`
3. **Pagination row** — show page controls below the table (always visible, never inside a scroll area)
4. **Scroll container annotation** — wrap the table in a scroll area placeholder if the table may exceed viewport height
5. **Search bar** — if the list supports search/filter, show a search input above the table

```html
<div class="section">
  <h2>Requests</h2>
  <div class="search-bar">
    <span class="field" style="display:inline-block;width:240px">[Search requests...]</span>
    <a href="#">Filter ▾</a>
  </div>
  <!-- SCROLL AREA: table scrolls vertically, pagination stays fixed below -->
  <div class="scroll-area">
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th class="sortable">Title ▲▼</th>
          <th class="sortable">Status ▲▼</th>
          <th class="sortable">Created ▼</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>REQ-001</td>
          <td>Sample Request</td>
          <td>Draft</td>
          <td>2026-01-15</td>
          <td><a href="request-detail.html">View</a></td>
        </tr>
        <tr>
          <td>REQ-002</td>
          <td>Another Request</td>
          <td>Submitted</td>
          <td>2026-01-14</td>
          <td><a href="request-detail.html">View</a></td>
        </tr>
        <tr><td colspan="5" style="text-align:center;color:#999;font-style:italic">[... more rows ...]</td></tr>
      </tbody>
    </table>
  </div>
  <!-- PAGINATION: always visible, never inside scroll area -->
  <div class="pagination">
    <span>Showing 1–25 of 142</span>
    <span>◀ 1 2 3 ... 6 ▶</span>
    <span>Page size: [25 ▾]</span>
  </div>
</div>
<div class="actions">
  <a href="request-create.html" class="primary">+ New Request</a>
</div>
```

**CSS additions for list screens** (add inside the shared `<style>` block):

```css
.search-bar {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 12px;
}
.scroll-area {
  max-height: 400px;
  overflow-y: auto;
  border: 1px solid #ccc;
  margin-bottom: 0;
}
th.sortable { cursor: pointer; color: #0066cc; }
th.sortable:hover { text-decoration: underline; }
.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #e8e8e8;
  border: 1px solid #ccc;
  border-top: none;
  font-size: 0.85em;
  color: #555;
}
```

**Rules for list wireframes:**

- The `.scroll-area` represents the scrollable grid container. The table header should be sticky (in implementation, not in the wireframe).
- The `.pagination` row is a SIBLING of `.scroll-area`, never inside it — this ensures pagination stays visible when scrolling.
- Mark the default sort column with a single arrow (`▲` or `▼`). Other sortable columns show `▲▼`.
- If a list will have more than ~50 records, pagination is MANDATORY.
- If a list will have more than ~15 visible rows, the scroll container is MANDATORY.

### Detail/Edit Form Screen

Use `.form-group` blocks with placeholder field values:

```html
<div class="section">
  <h2>Request Details</h2>
  <div class="form-group">
    <label>Title</label>
    <div class="field">[Request title text]</div>
  </div>
  <div class="form-group">
    <label>Description</label>
    <div class="field">[Multi-line description text]</div>
  </div>
  <div class="form-group">
    <label>Status</label>
    <div class="field">[Draft / Submitted / Approved / Rejected]</div>
  </div>
</div>
<div class="actions">
  <a href="requests.html">Cancel</a>
  <a href="requests.html" class="primary">Save</a>
  <a href="request-detail.html" class="danger">Delete</a>
</div>
```

### Dashboard/Home Screen

Use placeholder blocks for dashboard widgets:

```html
<div class="section">
  <h2>My Dashboard</h2>
  <div class="placeholder">[Chart: Requests by Status — bar chart placeholder]</div>
  <div class="placeholder">[List: My Recent Requests — 5 most recent]</div>
  <div class="placeholder">[Counter: Pending Approvals — badge with count]</div>
</div>
<div class="actions">
  <a href="requests.html" class="primary">View All Requests</a>
  <a href="request-create.html">+ New Request</a>
</div>
```

### Placeholder Content Block

For any area where the exact content is TBD:

```html
<div class="placeholder">[Description of what goes here]</div>
```

### Action Buttons

Represent all actions as anchor links. Use `.primary` for the main action
and `.danger` for destructive actions:

```html
<div class="actions">
  <a href="previous-screen.html">Back</a>
  <a href="next-screen.html" class="primary">Submit</a>
  <a href="confirm-delete.html" class="danger">Delete</a>
</div>
```

---

## Framework-Specific Layout Patterns

> **Wireframes are low-fidelity, but their layout structure must match the target framework.**
> A wireframe with generic full-width centered layout will produce a Developer implementation
> with generic full-width centered layout — even if the plan says "Fluent UI app shell." The
> wireframe's spatial structure is what the Developer builds from. Get it right here.

### Fluent UI Business App Layout

When the build path is **Power Apps Code App** (Fluent UI v9), wireframes MUST use
this spatial structure. Load `ui-fluentui-react` for the reference patterns.

```
┌──────────────────────────────────────────────────┐
│ TOP BAR: App name | breadcrumb | user/settings   │
├────────┬─────────────────────────────────────────┤
│ LEFT   │ CONTENT AREA                            │
│ NAV    │                                         │
│        │ ┌─ Command Bar ──────────────────────┐  │
│ • Home │ │ + New  │ Edit │ Delete │ ⋯ More   │  │
│ • List │ └────────────────────────────────────┘  │
│ • ...  │ ┌─ Scroll Container (flex-grow:1) ───┐  │
│        │ │ DataGrid header (sticky)            │  │
│        │ │ Row 1                               │  │
│        │ │ Row 2                               │  │
│        │ │ ...                                 │  │
│        │ └────────────────────────────────────┘  │
│        │ ┌─ Pagination (fixed below grid) ────┐  │
│        │ │ 1-25 of 142  │ ◀ 1 2 3 ▶ │ 25 ▾  │  │
│        │ └────────────────────────────────────┘  │
└────────┴─────────────────────────────────────────┘
```

**Key structural rules for Fluent UI wireframes:**

- **App shell with left nav** — nav is a permanent sidebar, not a top nav bar. Mark the
  current section with `class="current"`. Use grouped/collapsible sections if >8 items.
- **Top bar** — app name on the left, breadcrumb in center or below, user menu on right.
- **Command bar above lists** — action buttons sit above the grid, not below. Use icon
  labels: `+ New`, `✏ Edit`, `🗑 Delete`, `⋯ More`.
- **DataGrid** — use the scroll container + fixed pagination layout from the List/Table
  section. Headers must be annotated as sticky. Sort indicators on sortable columns.
- **Record forms** — use horizontal tab groups (`Tab 1 | Tab 2 | Tab 3`) at the top of
  the content area. Each tab contains form groups. Place Save/Cancel in a command bar or
  sticky footer — not inline.
- **Drawers/Dialogs** — for Quick Create and side-panel edit, annotate as
  `[DRAWER: right-side panel, 400px wide]` or `[DIALOG: centered modal, 600px]`.
- **No centered `max-width: 960px` layout** — Fluent apps fill the viewport. The content
  area is the remaining space after the left nav.

**Fluent wireframe CSS overrides** (add to the shared `<style>` block):

```css
body {
  max-width: none;  /* Override the default centered layout */
  padding: 0;
  display: flex;
  flex-direction: column;
  height: 100vh;
}
.app-shell {
  display: flex;
  flex: 1;
  min-height: 0;
}
.left-nav {
  width: 220px;
  background: #e8e8e8;
  border-right: 1px solid #ccc;
  padding: 12px 0;
  flex-shrink: 0;
}
.left-nav a {
  display: block;
  padding: 8px 16px;
  color: #333;
  text-decoration: none;
}
.left-nav a.current {
  background: #d0d0d0;
  font-weight: bold;
  border-left: 3px solid #0066cc;
}
.content-area {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 16px;
}
.top-bar {
  background: #e0e0e0;
  padding: 8px 16px;
  border-bottom: 1px solid #ccc;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.command-bar {
  display: flex;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid #eee;
  margin-bottom: 8px;
}
.tab-bar {
  display: flex;
  gap: 0;
  border-bottom: 2px solid #ccc;
  margin-bottom: 16px;
}
.tab-bar a {
  padding: 8px 16px;
  text-decoration: none;
  color: #666;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
}
.tab-bar a.current {
  color: #0066cc;
  border-bottom-color: #0066cc;
  font-weight: bold;
}
```

### Power Pages Website Layout

When the build path is **Power Pages code site**, wireframes MUST use
this spatial structure. Load `ui-website` for the reference patterns.

```
┌──────────────────────────────────────────────────┐
│ TOP NAV: Logo | Home | About | Login/Profile     │
├──────────────────────────────────────────────────┤
│ HERO SECTION (conditional — home/landing only)   │
│ [Headline + CTA button]                          │
├──────────────────────────────────────────────────┤
│ CONTENT (responsive columns)                     │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐          │
│ │  Card 1   │ │  Card 2   │ │  Card 3   │        │
│ └──────────┘ └──────────┘ └──────────┘          │
│                                                  │
│ [Full-width section / form / list]               │
├──────────────────────────────────────────────────┤
│ FOOTER: Links | Contact | © 2026                 │
└──────────────────────────────────────────────────┘
```

**Key structural rules for Power Pages wireframes:**

- **Top nav bar** — horizontal nav across the top, not a left sidebar.
  Show Logo/brand name on the left, navigation links centered or left-aligned,
  auth state on the right (`Login` / `[Username] ▾`).
- **Two states per page** — annotate what anonymous users see vs authenticated users.
  Use `[ANONYMOUS: shows login prompt]` / `[AUTHENTICATED: shows dashboard]` blocks.
- **Responsive columns** — use card grids for browse/discovery pages. Annotate
  breakpoints: `[3 columns desktop → 2 tablet → 1 mobile]`.
- **Hero sections** — full-width banner with headline and CTA on landing pages.
- **Footer** — present on every page with site links and legal.
- **Forms** — standard vertical form layout (`max-width: 600px` centered), not
  drawer/dialog patterns. Forms are full pages on Power Pages.
- **Table permissions awareness** — annotate any data that's filtered by web role:
  `[Filtered: shows only user's own records]` vs `[Admin: shows all records]`.
- **Centered `max-width` layout is correct** — Power Pages sites use centered
  content widths. The default wireframe `max-width: 960px` is appropriate.

**Power Pages wireframe CSS additions** (add to the shared `<style>` block):

```css
.site-header {
  background: #e0e0e0;
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #ccc;
}
.site-header .logo { font-weight: bold; font-size: 1.2em; }
.site-header nav { display: flex; gap: 16px; }
.site-header .auth { font-size: 0.9em; }
.hero {
  background: #d0d0d0;
  padding: 48px 16px;
  text-align: center;
  margin-bottom: 24px;
  border: 2px dashed #bbb;
}
.hero h1 { font-size: 1.8em; margin-bottom: 12px; border: none; }
.card-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}
.card {
  background: #fff;
  border: 1px solid #ccc;
  padding: 16px;
}
.card h3 { margin-bottom: 8px; }
.auth-state {
  background: #fff3cd;
  border: 1px solid #ffc107;
  padding: 8px 12px;
  margin-bottom: 16px;
  font-size: 0.85em;
}
.site-footer {
  background: #e0e0e0;
  padding: 16px;
  margin-top: 32px;
  border-top: 1px solid #ccc;
  font-size: 0.85em;
  color: #666;
  text-align: center;
}
```

---

## Conventions Checklist

When creating each wireframe file, verify:

- [ ] File uses the shared CSS boilerplate (copy the full `<style>` block)
- [ ] Nav bar is present with links to all top-level screens
- [ ] Current page is marked with `class="current"` in the nav
- [ ] Detail/child pages have a breadcrumb with links back to parent
- [ ] Role-restricted pages show a `.role-badge` at the top
- [ ] All actions link to actual destination files
- [ ] Placeholder blocks describe what content will appear
- [ ] Form fields use `.form-group` with label and `.field` placeholder
- [ ] No external CSS, JS, images, or dependencies — pure inline HTML
- [ ] Title follows the pattern: `[Screen Name] — Wireframe`
- [ ] List screens show sortable column indicators (`▲▼`) on sortable headers
- [ ] List screens show a default sort column/direction
- [ ] List screens include a `.pagination` row as a sibling of `.scroll-area`
- [ ] List screens with >15 expected rows use a `.scroll-area` wrapper
- [ ] List screens include search/filter bar if the UX spec calls for filtering
- [ ] **Fluent UI builds** use app-shell layout (left nav + top bar + content area), NOT centered `max-width` body
- [ ] **Fluent UI builds** use command bars above lists, tab bars on record forms, drawer/dialog annotations
- [ ] **Power Pages builds** use top nav bar + hero + footer layout, NOT left-nav app shell
- [ ] **Power Pages builds** show anonymous vs authenticated state annotations on role-dependent screens
- [ ] Layout structure matches the Framework-Specific Layout Patterns section for the chosen build path

---

## Validation Checklist

After creating all wireframe files, verify the complete set:

- [ ] Every screen in the file plan has a corresponding `.html` file
- [ ] Every `<a href>` target exists as an actual file in `docs/wireframes/`
- [ ] Every page has navigation back to at least one parent/sibling
- [ ] Every critical user journey is completable by clicking links
- [ ] No dead-end pages (every page has at least one outbound link)
- [ ] Role-restricted screens are annotated with `.role-badge`
- [ ] The wireframe file plan table matches the actual files 1:1
- [ ] Opening `docs/wireframes/index.html` in a browser provides a working clickable prototype
- [ ] Wireframe layout structure matches the target UI framework (Fluent UI app shell or Power Pages website)
