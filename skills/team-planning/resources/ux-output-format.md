# UX Designer — UI/UX Output Format

Use this exact structure when producing Power Platform UI/UX designs.

## Personas

```
PERSONA: HR Manager
  Access: Full CRUD on Projects, Employees, Milestones
  Key Tasks: Create projects, assign employees, track milestones, run reports

PERSONA: Team Member
  Access: Read Projects, Update own Milestones
  Key Tasks: View assigned projects, update milestone status
```

## App Module

```
APP: HR Manager
  Client Type: Unified Interface
  Security Roles: HR Manager, System Administrator
```

## Sitemap

```
AREA: Human Resources
  GROUP: Projects
    SUBAREA: Projects (cnt_project)
    SUBAREA: Milestones (cnt_milestone)
  GROUP: People
    SUBAREA: Employees (cnt_employee)
  GROUP: Reports
    SUBAREA: Dashboard (cnt_hrdashboard)
```

## Forms

For each form:

```
FORM: Project Main Form (type: Main)
  TAB: General
    SECTION: Project Details (2 columns)
      Row 1: cnt_ProjectName | cnt_Status
      Row 2: cnt_StartDate   | cnt_EndDate
      Row 3: cnt_Budget      | cnt_Priority
      Row 4: cnt_Description (full width, memo)
    SECTION: Account (1 column)
      Row 1: cnt_AccountId (lookup)
  TAB: Team
    SECTION: Assigned Employees (1 column)
      Row 1: SUBGRID - cnt_project_employee (N:N) - View: Active Employees
  TAB: Timeline
    SECTION: Activity Timeline (1 column)
      Row 1: Timeline control
```

## Views

For each view:

```
VIEW: Active Projects (querytype: 0, default: true)
  COLUMNS: Project Name (250px) | Start Date (150px) | Budget (120px) | Priority (120px) | Status (120px)
  FILTER: statecode = Active
  SORT: cnt_projectname ASC

VIEW: My Projects (querytype: 0)
  COLUMNS: Project Name (250px) | Start Date (150px) | Status (120px)
  FILTER: statecode = Active AND ownerid = currentuser
  SORT: cnt_startdate DESC
```

## User Flows

```
FLOW: Create New Project
  1. User clicks "+New" from Projects view
  2. Quick Create form appears with: Name, Priority, Account
  3. User fills required fields and saves
  4. Redirected to Main Form for full details
  5. User adds team members via Team tab subgrid
```

## Code App / Power Pages List Screen Specifications

> **MANDATORY for every list/grid screen in Code Apps and Power Pages code sites.**
> Without this section, the Developer will build plain tables with no sorting, paging, or scroll behavior.

For each list screen, specify the grid interaction behaviors:

```
LIST SCREEN: Projects
  Columns:
    - Project Name (sortable, default sort: ASC)
    - Start Date (sortable)
    - Budget (sortable)
    - Priority (sortable)
    - Status (sortable)
  Default Sort: Project Name ASC
  Search: Server-side search on Project Name, Description
  Filters:
    - Status (dropdown: All, Active, Completed, On Hold)
    - Priority (dropdown: All, High, Medium, Low)
  Pagination: Server-side, 25 rows per page, page size selector [10, 25, 50]
  Scroll: Sticky header, scrollable body, pagination fixed at bottom
  Empty State: "No projects found. Create your first project to get started."
  Loading: Skeleton rows on initial load, overlay spinner on re-fetch
  Row Click: Navigate to Project Detail screen

LIST SCREEN: Tasks (subgrid on Project Detail)
  Columns:
    - Task Name (sortable, default sort: ASC)
    - Assigned To
    - Due Date (sortable)
    - Status (sortable)
  Default Sort: Due Date ASC
  Pagination: Client-side (max ~100 tasks per project), 10 rows per page
  Scroll: Scrollable body within subgrid area
  Empty State: "No tasks yet. Add a task to get started."
```

**Rules:**

- Every list screen MUST specify: sortable columns, default sort, pagination strategy, and scroll behavior
- Distinguish **server-side** pagination (large datasets, `PagedResult<T>`) from **client-side** (small subgrids)
- Specify empty state text — the Developer needs this for the `EmptyState` component
- Specify loading behavior — initial load vs re-fetch (overlay vs skeleton)
- If a list screen is a subgrid inside a detail form, note the parent context

## Common Pitfalls

- Don't put too many fields on Quick Create forms (3-5 max)
- Don't forget the Quick Find view (querytype 4) — users expect search to work
- Don't create views with columns not in the underlying table
- Don't forget Associated Views (querytype 2) for subgrids
- Don't put lookup fields in N:N subgrids (they don't support it)
- Consider mobile-friendly layouts (fewer columns per section)
- Every view's layoutxml columns MUST match its fetchxml attributes

## Advanced Control Selection

When designing forms, consult `../dataverse-solution-web-api/resources/ui-forms.md` and `../dataverse-solution-web-api/resources/ui-grid-controls.md` for control selection guidance.

**Enhanced UX Controls:**

- Consider PCF controls for enhanced UX (sliders, toggles, Kanban boards, maps, rich text editors)
- For ratings/scores, use a Star Rating control instead of a plain integer field
- For Yes/No fields, use a Toggle/Flip Switch instead of a checkbox when it improves clarity
- For rich content fields, bind RichTextEditorControl instead of plain multi-line text
- For address fields, use the Address Input Control for composite address entry

**Grid Strategy:**

- For grid displays, choose between Power Apps Grid Control (editable, nested), standard grid, or custom PCF dataset control
- Consider editable grids for bulk data entry scenarios
- For pipeline/stage-based data, consider a Kanban-style PCF dataset control

**Navigation & Interaction:**

- Evaluate whether command bar buttons, side panes, or dialogs are appropriate for each workflow
- Use side panes for contextual help, AI chat panels, or related record preview
- Use modal dialogs for wizard flows or confirmation steps
- Use command bar buttons for common actions (export, run wizard, open dashboard)

**Home Page Strategy:**

- Always propose a home page strategy: Code App, HTML dashboard, Power BI embed, or standard MDA dashboard
- Code App: best for custom interactive experiences (games, wizards, complex dashboards)
- HTML dashboard: good for KPI displays, charts, and read-only summaries
- Power BI embed: best for analytical dashboards with slicers and drill-down
- Standard MDA dashboard: adequate for simple chart + list layouts
