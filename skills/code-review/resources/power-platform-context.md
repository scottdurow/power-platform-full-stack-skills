# Power Platform Architecture Context

When reviewing or auditing **Microsoft Power Platform** projects, consider:

## Frontend Types

- **Model-Driven Apps (MDA)** — Dataverse-native forms, views, dashboards. No custom code needed for standard CRUD.
- **Code Apps** — Standalone React/Vue apps on Power Platform. Use `@microsoft/power-apps` SDK. Load `power-apps-code-apps` skill.
- **Power Pages code sites** — React SPAs served via Power Pages with Dataverse Web API. Load `power-pages` skill.
- **Hybrid** — MDA with Code App home pages or web resource embeds for complex experiences.

## Data Layer

- Dataverse is the primary data store. Load `dataverse-solution-web-api` skill for schema design.
- Azure SQL is available via `shared_sql` connector for Code Apps (read `azure-sql-integration.md`).
- Always design Dataverse schema independently of the frontend choice.

## Architecture Patterns for Power Platform

- **IoC pattern** — Load `ioc-development-pattern` skill. Build against in-memory services first, swap to real backend later.
- **Service registry** — Centralized implementation switching (in-memory → Dataverse/SQL).
- **React Query** — TanStack Query for server state management with hierarchical query keys.
- **Feature-first structure** — Load `ui-vite-react` skill. Organize by feature, not by file type.

## Key Constraints

- Code Apps CANNOT be embedded inside MDAs (use web resources or PCF for that).
- Power Pages code sites require web role security configuration.
- Dataverse has permanent design decisions (column types, table names, ownership type) — design carefully.
- Load `dataverse-data-review` skill to validate schema proposals against 74+ rules.
