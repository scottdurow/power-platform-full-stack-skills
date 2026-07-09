# Fluent UI React v9 — Lessons Learned Index

Every rule below was learned from a real bug. Each now lives in its corresponding
resource file with full code examples. Use this index to quickly find specific lessons.

---

## Verification Checklist

Before submitting any Fluent UI v9 business app code, verify ALL of the following:

- [ ] `<FluentProvider>` has `style={{ height: '100%' }}` — see `SKILL.md`
- [ ] HTML/body/#root all have `height: 100%` — see `SKILL.md`
- [ ] Dark mode toggle exists, theme stored in context, persisted to localStorage — see `SKILL.md`
- [ ] All `<Divider />` in flex containers have `style={{ flexGrow: 0 }}` — see `layout-patterns.md`
- [ ] LeftNav has `flexShrink: 0` — see `pattern-app-shell-nav.md`
- [ ] Main content area has `minWidth: 0` — see `layout-patterns.md`
- [ ] Scroll containers have `minHeight: 0` — see `layout-patterns.md`
- [ ] All DataGrids have `getRowId` with stable IDs — see `pattern-data-grid.md`
- [ ] All clickable Cards have `role`, `tabIndex`, keyboard handlers — see `pattern-list-detail.md`
- [ ] Dashboard KPI cards navigate to filtered list views — see `pattern-list-detail.md`
- [ ] List screens read filter state from URL search params — see `pattern-entity-list-advanced.md`
- [ ] View mode stored in URL search params — see `pattern-entity-list-advanced.md`
- [ ] Pagination is outside the scroll container — see `pattern-data-grid.md`
- [ ] All colors use design tokens (no hardcoded hex) — see `styling-griffel.md`
- [ ] All styles use `makeStyles` (no inline styles except Divider flexGrow fix) — see `styling-griffel.md`
- [ ] Transition properties use longhand form in makeStyles — see `styling-griffel.md`
- [ ] Status badges use Fluent Badge colors or token-based styles — see `SKILL.md`
- [ ] DataGrid sticky header cells have individual `backgroundColor` — see `pattern-data-grid.md`
- [ ] Loading overlay uses theme-aware background (not hardcoded white) — see `pattern-data-grid.md`
- [ ] Server-paged DataGrid uses controlled sort (not client-side `compare`) — see `pattern-data-grid.md`
- [ ] Sort/filter changes reset `currentPage` to 1 — see `pattern-data-grid.md`
- [ ] Resizable column containers have `overflowX: auto` — see `pattern-data-grid.md`
- [ ] Detail screens separate Loading/Error/Not-Found states — see `pattern-record-form.md`
- [ ] Dirty form protection uses both `beforeunload` and `useBlocker` — see `pattern-form.md`
- [ ] ErrorBoundary wraps the app in `App.tsx` — see `SKILL.md` → Mandatory Shell Scaffold
- [ ] `<Suspense>` with Spinner fallback wraps `<Routes>` — see `SKILL.md` → Mandatory Shell Scaffold
- [ ] NotificationBridge + Zustand notificationStore are scaffolded — see `SKILL.md` → Mandatory Shell Scaffold
- [ ] `zustand` is in project dependencies — see `SKILL.md` → Mandatory Shell Scaffold
- [ ] Scrollbar CSS uses Fluent design tokens — see `SKILL.md` → Mandatory Shell Scaffold
- [ ] `webLightTheme` is the default (not `webDarkTheme`) — see `SKILL.md` → FluentProvider
- [ ] DataGrid sort uses controlled `sortState` prop (never uncontrolled) — see `pattern-data-grid.md`
- [ ] `onSortChange` uses callback's `sortDirection` (never local toggle logic) — see `pattern-data-grid.md`
- [ ] Column IDs mapped to service fields via `SORT_MAP` — see `pattern-data-grid.md`
- [ ] `onCheckedValueChange` placed on `<Menu>`, NOT on `<MenuList>` — Fluent v9 API requirement
- [ ] Controlled `Dropdown`/`Combobox` set selection via `selectedOptions` (NOT `value`) — see `pattern-form.md`
- [ ] `SpinButton` NOT used with controlled `displayValue` — use plain `Input` with currency/number parsing instead
- [ ] Delete confirmation dialogs show the record name, not a generic message
- [ ] DataGrid `compare` functions declare 2 parameters (not `() => 0`) — see `pattern-data-grid.md`
- [ ] Drawer imports use `OverlayDrawer` / `InlineDrawer` (NOT `DrawerOverlay` / `DrawerInline`) — see `pattern-dialog-drawer.md`
- [ ] CSS Grid covered cells return hidden placeholder, not `null` — see `styling-griffel.md`
- [ ] Griffel border properties use longhand (not `borderWidth`/`borderColor` shorthand) — see `styling-griffel.md`

---

## Lesson Location Map

| # | Lesson | Now in |
|---|--------|--------|
| 1 | Divider `flexGrow: 1` default | `layout-patterns.md` → Divider in Flex Containers |
| 2 | FluentProvider height chain | `SKILL.md` → FluentProvider Height Chain |
| 3 | DataGrid column header compound elements | `pattern-data-grid.md` → DataGrid rules |
| 4 | makeStyles over inline styles | `styling-griffel.md` → No Inline Styles |
| 5 | Dashboard KPI cards must be clickable | `pattern-list-detail.md` → Dashboard KPI Cards |
| 6 | Dark mode toggle required | `SKILL.md` → Dark Mode Toggle |
| 7 | AppShell flex `minWidth: 0` / `minHeight: 0` | `layout-patterns.md` → Flex Container Overflow Rules |
| 8 | LeftNav `flexShrink: 0` mandatory | `pattern-app-shell-nav.md` → Flex Layout NON-NEGOTIABLES |
| 9 | Transition shorthand unreliable in Griffel | `styling-griffel.md` → Transition Properties |
| 10 | DataGrid `getRowId` must be stable | `pattern-data-grid.md` → DataGrid rules |
| 11 | Clickable Cards need `role` + keyboard | `pattern-list-detail.md` → Clickable Cards |
| 12 | Pagination outside scroll container | `pattern-data-grid.md` → Page Layout Structure |
| 13 | Status badges use design tokens | `SKILL.md` → Status & Option Set Color Config |
| 14 | List screen filter state from URL params | `pattern-entity-list-advanced.md` → URL Search Params |
| 15 | DataGrid container must be proper scroll container | `pattern-data-grid.md` → Page Layout Structure |
| 16 | Pagination must be sibling, not child | `pattern-data-grid.md` → Page Layout Structure |
| 17 | Sticky header cells need individual backgrounds | `pattern-data-grid.md` → DataGrid rules |
| 18 | Loading overlay pattern (not spinner replacement) | `pattern-data-grid.md` → Loading Overlay |
| 19 | Server-side sort, not client-side on paged data | `pattern-data-grid.md` → Controlled Sort State |
| 20 | Reset to page 1 on filter/sort change | `pattern-data-grid.md` → Controlled Sort State |
| 21 | Resizable columns need `overflowX: auto` | `pattern-data-grid.md` → Column Sizing Configuration |
| 22 | Separate Loading/Error/Not-Found states | `pattern-record-form.md` → Detail Screen Loading States |
| 23 | Loading overlay must be theme-aware | `pattern-data-grid.md` → Loading Overlay |
| 24 | URL search params for view mode | `pattern-entity-list-advanced.md` → URL Search Params for View Mode |
| 25 | ErrorBoundary mandatory in App.tsx | `SKILL.md` → Mandatory Shell Scaffold |
| 26 | Suspense wrapper mandatory in App.tsx | `SKILL.md` → Mandatory Shell Scaffold |
| 27 | NotificationBridge + Zustand mandatory | `SKILL.md` → Mandatory Shell Scaffold |
| 28 | webLightTheme default for business apps | `SKILL.md` → FluentProvider |
| 29 | Scrollbar CSS with Fluent tokens | `SKILL.md` → Mandatory Shell Scaffold |
| 30 | Never use uncontrolled DataGrid sort | `pattern-data-grid.md` → Sorting Anti-Patterns |
| 31 | Never derive sortDirection from toggle | `pattern-data-grid.md` → Sorting Anti-Patterns |
| 32 | SORT_MAP decouples columnId from fields | `pattern-data-grid.md` → Sorting Anti-Patterns |
| 33 | `onCheckedValueChange` on `<Menu>` not `<MenuList>` | `lessons-learned.md` → Verification Checklist |
| 34 | `SpinButton` controlled `displayValue` loses values — use `Input` | `lessons-learned.md` → Verification Checklist |
| 35 | Delete confirmation shows record name | `lessons-learned.md` → Verification Checklist |
| 36 | AppShell uses `100%`/`100%` not `100vh`/`100vw` for iframe | `pattern-app-shell-nav.md` → root styles |
| 37 | `compare` function must declare params for sort arrows | `pattern-data-grid.md` → DataGrid rules |
| 38 | `DrawerOverlay` renamed to `OverlayDrawer` | `pattern-dialog-drawer.md` → Drawer types |
| 39 | CSS Grid: return hidden placeholder, not null | `styling-griffel.md` → CSS Grid |
| 40 | Griffel border shorthands may not compile | `styling-griffel.md` → Griffel Border Shorthands |
