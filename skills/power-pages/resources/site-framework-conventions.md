# Framework Conventions

Shared reference for skills that need to locate key files in a Power Pages code site. Used by `create-site`, `add-seo`, and any future skills that interact with the site project structure.

---

## Framework

Power Pages code sites use **React with Vite**.

| Framework | Build Tool | Router | Build Output | Public Directory | Index HTML |
|-----------|-----------|--------|--------------|-----------------|------------|
| React | Vite | react-router-dom | `dist` | `public/` | `index.html` (project root) |

## Framework Detection

Read `package.json` and check for `react` and `react-dom` in dependencies.

## Route Discovery

Scan the project router configuration to discover all existing page routes:

- **React**: Check `src/` for route definitions (react-router-dom)
