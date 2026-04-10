# Azure SQL Integration for Code Apps

Guide for connecting Power Apps Code Apps to Azure SQL Database using the `shared_sql` connector.
Azure SQL integration works through stored procedures, not direct table access.

> **SDK Note:** This resource is compatible with `@microsoft/power-apps` SDK v1.0.3+.
> Do NOT call `initialize()` — it was removed in SDK v1.0. Data calls and context retrieval
> can be made immediately. See the main SKILL.md critical rules.

---

## Prerequisites

Before connecting your Code App to Azure SQL:

1. **Azure SQL Database** with tables and stored procedures already created
2. **Network firewall rules** configured to allow access from Azure services
3. **Microsoft Entra ID authentication** configured on the SQL Server
4. **Code App initialized** with `pac code init` already complete

---

## Step 1: Create a SQL Server Connection in Power Platform

1. Open [Power Apps](https://make.powerapps.com)
2. Select your **Environment**
3. Navigate to **Connections** (may be in the **... More** menu)
4. Select **+ New Connection**
5. Search for and select **SQL Server**
6. Select Authentication type: **Microsoft Entra ID Integrated**
7. Select **Create** and sign in via the popup authentication prompt

---

## Step 2: Find Your Connection ID

List the available connections in your environment:

```bash
pac connection list
```

Identify the SQL Server connection you just created and copy its **Connection ID**.

---

## Step 3: Add the SQL Data Source

Use `pac code add-data-source` with the `shared_sql` connector type:

```bash
pac code add-data-source -a "shared_sql" -c "[CONNECTION_ID]" -d "[SQL_SERVER],[DATABASE]" -sp "dbo.StoredProcedureName"
```

### Parameters

| Parameter | Description | Example |
|-----------|-------------|---------|
| `-a` | Connector type (always `"shared_sql"` for Azure SQL) | `"shared_sql"` |
| `-c` | Connection ID from `pac connection list` | `"aaaa0000bb11222233cc444444dddddd"` |
| `-d` | Server and database, comma-separated | `"sql-myapp-dev.database.windows.net,sqldb-myapp-dev"` |
| `-sp` | Stored procedure name with schema | `"dbo.GetAllProjects"` |

### Full Example

```bash
pac code add-data-source -a "shared_sql" \
  -c "aaaa0000bb11222233cc444444dddddd" \
  -d "sql-codeapps-dev.database.windows.net,sqldb-codeapps-dev" \
  -sp "dbo.GetAllProjects"
```

Repeat for each stored procedure your app needs.

---

## Step 4: Use the Generated Service Files

The `pac code add-data-source` command generates TypeScript service files in the `generated/` directory
(or `Services/` and `Models/` depending on SDK version). Each stored procedure gets its own service class.

### Data Access Pattern

```typescript
import { GetAllProjectsService } from "./generated/services/GetAllProjectsService";

// Call the stored procedure
const result = await GetAllProjectsService.GetAllProjects();

// Access results via ResultSets.Table1
if (result.success && result.data?.ResultSets?.Table1) {
  const projects = Array.isArray(result.data.ResultSets.Table1)
    ? result.data.ResultSets.Table1
    : [result.data.ResultSets.Table1];

  // Use the typed project data
  console.log(`Loaded ${projects.length} projects`);
}
```

### Key Differences from Dataverse Services

| Aspect | Dataverse | Azure SQL |
|--------|-----------|-----------|
| Connector type | `dataverse` | `shared_sql` |
| Data access | CRUD methods (`create`, `get`, `getAll`, `update`, `delete`) | Stored procedure calls |
| Result format | Direct entity arrays | `ResultSets.Table1` wrapper |
| Query options | `IGetAllOptions` (OData filters) | Stored procedure parameters |
| Schema source | Dataverse table metadata | SQL stored procedure signatures |

---

## Development Strategy

For fast local development, use the `ioc-development-pattern` skill to build against in-memory
test data before connecting to Azure SQL. Define service interfaces, implement in-memory versions,
build the full UI, then swap to Azure SQL implementations using the generated stored procedure
service classes shown above. This eliminates environment and database dependencies during UI development.

---

## Important Notes

- **Stored procedures only** — Azure SQL integration works through stored procedures, not direct table access. Create stored procedures for all data operations you need.
- **Connection must be active** — The Power Platform SQL Server connection must remain active and authenticated. If it expires, data calls will fail.
- **No OData query options** — Unlike Dataverse data sources, Azure SQL does not support `$filter`, `$select`, `$orderBy`, etc. All query logic must be in the stored procedures.
- **ResultSets wrapper** — SQL results come wrapped in `ResultSets.Table1`. Always check for array vs single object.
