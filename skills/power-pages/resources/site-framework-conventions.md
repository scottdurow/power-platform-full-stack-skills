# Framework Conventions

Shared reference for skills that need to locate key files in a Power Pages code site. Used by `create-site`, `add-seo`, and any future skills that interact with the site project structure.

---

## Framework

Power Pages code sites use **React with Vite**.

| Framework | Build Tool | Router | Build Output | Public Directory | Index HTML |
|-----------|-----------|--------|--------------|-----------------|------------|
| React | Vite | react-router-dom (**HashRouter**) | `dist` | `public/` | `index.html` (project root) |

### Routing: always use `HashRouter`, never `BrowserRouter`

**When this applies:** every Power Pages code site that has more than one client-side route.

Power Pages does **not** provide a server-side SPA fallback that rewrites unknown paths to `index.html`. With `BrowserRouter`, the app works only while you navigate in-app from the landing page — the moment a user **deep-links** to a route (`/about`), **hard-refreshes** a non-root route, or uses **browser back/forward** to a path the server has never seen, Power Pages returns its built-in **"Page Not Found" (404)** screen instead of the app.

`HashRouter` keeps the route after the URL hash (`/#/about`), so the browser always requests the root document and routing resolves client-side. Migration is a one-line change in `src/main.tsx` (`BrowserRouter` → `HashRouter`); `<Routes>`, `<Route>`, `<Link>`, and `useLocation()` are all unchanged, and active-nav highlighting still works. The React scaffold in `assets/react/` already ships with `HashRouter` for this reason — do not switch it back to `BrowserRouter`.

## Framework Detection

Read `package.json` and check for `react` and `react-dom` in dependencies.

## Route Discovery

Scan the project router configuration to discover all existing page routes:

- **React**: Check `src/` for route definitions (react-router-dom)
