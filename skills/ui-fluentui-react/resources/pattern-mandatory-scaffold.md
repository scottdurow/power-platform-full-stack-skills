# Mandatory Scaffold Checklist

Every new business app MUST have these components scaffolded before any feature
development begins. If any item is missing, the scaffold is **incomplete** — do NOT
proceed to feature work.

---

## Required Dependencies

```bash
npm install @fluentui/react-components @fluentui/react-icons @tanstack/react-query react-router-dom zustand
```

> **`zustand` is required** for the notification store and nav state persistence.
> Without it, mutations give no user feedback and nav collapse state is lost.

---

## Required Shell Components

| Component | Location | Template Source | Mandatory? |
|---|---|---|---|
| `AppShell` | `shared/components/AppShell.tsx` | `pattern-app-shell-nav.md` → AppShell Layout | ✅ YES |
| `TopBar` | `shared/components/TopBar.tsx` | `pattern-app-shell-nav.md` → Top Bar | ✅ YES |
| `LeftNav` | `shared/components/LeftNav.tsx` | `pattern-app-shell-nav.md` → Left Navigation | ✅ YES |
| `ErrorBoundary` | `shared/components/ErrorBoundary.tsx` | `pattern-errorboundary.md` | ✅ YES |
| `NotificationBridge` | `shared/components/NotificationBridge.tsx` | `pattern-notifications-zustand.md` | ✅ YES |
| `notificationStore` | `shared/stores/notificationStore.ts` | `pattern-notifications-zustand.md` | ✅ YES |
| Suspense wrapper | In `App.tsx` | This file (see below) | ✅ YES |

---

## NON-NEGOTIABLE: TopBar Requirements

The TopBar is NOT optional. Every business app shell MUST include a TopBar with:

1. **Hamburger toggle button** — toggles the LeftNav between expanded/collapsed
2. **App title** — the application name
3. **User profile display** — avatar + display name (from auth context or mock data in dev)
4. **Dark/light theme toggle** — switches between `webLightTheme` and `webDarkTheme`, persisted to `localStorage` (see `SKILL.md` → Dark Mode Toggle)

See `pattern-app-shell-nav.md` → "Top Bar" for the full template.

---

## NON-NEGOTIABLE: Responsive Collapsible Navigation

The LeftNav MUST support:

1. **Expanded mode** (240–280px) — shows icons + labels
2. **Collapsed mode** (48px) — shows icons only, with tooltips
3. **Hamburger toggle** — user can manually expand/collapse
4. **Auto-collapse at narrow viewports** — collapse at ≤768px using `matchMedia`
5. **Animated transition** — `transition: "width 200ms ease"` on the nav container

See `pattern-app-shell-nav.md` → "Left Navigation" and "Responsive Behavior" for templates.

### Anti-patterns

```tsx
// ❌ WRONG: Static fixed-width nav with no collapse
<nav style={{ width: '220px' }}>

// ❌ WRONG: No hamburger button in TopBar
<header>{/* just a title */}</header>

// ✅ CORRECT: Collapsible nav with responsive auto-collapse
<LeftNav collapsed={navCollapsed} onToggleCollapse={() => setNavCollapsed(p => !p)} />
<TopBar onToggleNav={() => setNavCollapsed(p => !p)} />
```

---

## Required `main.tsx` Structure

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { FluentProvider, webLightTheme } from "@fluentui/react-components";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60 * 1000, retry: 1, refetchOnWindowFocus: false },
    mutations: { retry: 0 },
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <FluentProvider theme={webLightTheme} style={{ height: "100%" }}>
      <QueryClientProvider client={queryClient}>
        <HashRouter>
          <App />
        </HashRouter>
      </QueryClientProvider>
    </FluentProvider>
  </React.StrictMode>
);
```

**Rules:**

- Default to `webLightTheme` for business apps (not `webDarkTheme`)
- `style={{ height: "100%" }}` on FluentProvider is required for the height chain
- `HashRouter` is required for Power Apps Code Apps

---

## Required `App.tsx` Structure

```tsx
import { Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Spinner } from "@fluentui/react-components";
import { ErrorBoundary } from "./shared/components/ErrorBoundary";
import { NotificationBridge } from "./shared/components/NotificationBridge";
import { AppShell } from "./shared/components/AppShell";

export default function App() {
  return (
    <ErrorBoundary>
      <NotificationBridge />
      <Suspense fallback={
        <div style={{ display: "flex", justifyContent: "center", padding: "48px" }}>
          <Spinner label="Loading..." />
        </div>
      }>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            {/* ... feature routes ... */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
```

**Rules:**

- `ErrorBoundary` wraps the entire app — catches unhandled React errors
- `NotificationBridge` is inside the FluentProvider tree (from main.tsx)
- `Suspense` wraps `Routes` with a `Spinner` fallback for lazy-loaded pages
- `AppShell` is the layout route — renders LeftNav + TopBar + `<Outlet />`

---

## Required `index.css` Structure

```css
html, body, #root {
  margin: 0;
  padding: 0;
  height: 100%;
  font-family: var(--fontFamilyBase);
}

body {
  overflow: hidden;
}

/* Fluent-compatible scrollbar styling */
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background-color: var(--colorNeutralStroke1); border-radius: 4px; }
::-webkit-scrollbar-thumb:hover { background-color: var(--colorNeutralStroke1Hover); }
```

---

## Scaffold Verification

After scaffolding, verify ALL of the following before starting feature work:

- [ ] `npm run build` succeeds with zero errors
- [ ] App renders with AppShell (LeftNav + TopBar + content area)
- [ ] Hamburger button toggles nav between expanded and collapsed
- [ ] Nav auto-collapses at viewport ≤ 768px
- [ ] Nav shows tooltips on icons when collapsed
- [ ] TopBar shows app title and user profile area
- [ ] ErrorBoundary catches errors (test by throwing in a component)
- [ ] Toast notifications appear (test with `useNotificationStore.getState().enqueue(...)`)
- [ ] 404 route works for unknown paths
- [ ] `webLightTheme` is applied (not dark theme)
- [ ] Dark/light theme toggle exists in TopBar, persisted to `localStorage` — see `SKILL.md` → Dark Mode Toggle
- [ ] Scrollbar styling uses Fluent design tokens
