# Dataverse MCP Server Setup

Configure the Microsoft Dataverse MCP server to give GitHub Copilot direct access to your Dataverse environment for querying tables, reading/writing records, and exploring schema — all via natural language.

**Package:** `@microsoft/dataverse` (npm)
**Transport:** HTTP (Copilot connects to the Dataverse MCP endpoint directly)

---

## What the MCP Server Can Do

| Capability | MCP Tool | Notes |
|---|---|---|
| List all tables | `list_tables` | Returns table names and descriptions |
| Describe a table's columns | `describe_table` | Returns column names, types, relationships |
| Query records (SQL) | `read_query` | Dataverse SQL subset (see limitations below) |
| Create a record | `create_record` | Single record at a time |
| Update a record | `update_record` | Single record by ID |
| Delete a record | `delete_record` | Single record by ID |
| Create a table | `create_table` | Basic table creation |
| Update a table (add columns) | `update_table` | Add columns to existing tables |

### What MCP Does NOT Support

These require the Web API directly (see other resources in this skill):

- **Forms** (systemforms / FormXml)
- **Views** (savedqueries / FetchXml + LayoutXml)
- **Relationships** (1:N, N:N creation)
- **Option Sets** (global choice definitions)
- **Solutions** (export/import/pack/unpack)
- **Bulk operations** (use Web API `$batch` for 50+ records)
- **`$apply` aggregation** queries

### Dataverse SQL Limitations (read_query)

The `read_query` tool uses Dataverse SQL, which does **NOT** support:

- `DISTINCT`, `HAVING`, subqueries
- `OFFSET`, `UNION`
- `CASE`/`IF`, `CAST`/`CONVERT`
- Date functions
- For analytical queries needing these, use the Web API with `$filter`/`$apply` instead

---

## Prerequisites

- **Node.js 18+** installed (`node --version`)
- **PAC CLI** authenticated to the target environment (`pac env who`)
- **Azure AD admin consent** granted for the MCP client app (one-time per tenant)
- **MCP client enabled** in the environment's admin-center settings (one-time per environment)

> The admin-portal side of this (which client to enable, the app IDs, roles, preview endpoint, and cost/security notes) is consolidated in [`../../dataverse-prerequisites/resources/admin-portal-settings.md`](../../dataverse-prerequisites/resources/admin-portal-settings.md) §A. Steps 4–5 below are the short version.

---

## Step 1 — Get the Environment URL

Use the URL from `pac env who`, or from your `.env` file:

```powershell
pac env who
# Extract the Environment URL, e.g., https://orgfbb52bb7.crm.dynamics.com
```

Strip any trailing slash. This is `{ENV_URL}` for all subsequent steps.

---

## Step 2 — Choose the MCP Endpoint

| Endpoint | URL | Status |
|---|---|---|
| **GA** (default) | `{ENV_URL}/api/mcp` | Generally Available |
| **Preview** | `{ENV_URL}/api/mcp_preview` | Preview features, may change |

Use GA unless you specifically need preview features.

---

## Step 3 — Configure for GitHub Copilot

### Option A: Global (all projects)

Create or update `~/.copilot/mcp-config.json`:

```json
{
  "mcpServers": {
    "DataverseMcp": {
      "type": "http",
      "url": "https://<org>.crm.dynamics.com/api/mcp"
    }
  }
}
```

### Option B: Project-scoped

Create `.vscode/mcp.json` in your workspace root:

```json
{
  "servers": {
    "DataverseMCPServer": {
      "url": "https://<org>.crm.dynamics.com/api/mcp",
      "type": "http"
    }
  },
  "inputs": []
}
```

**Naming convention:** Use `DataverseMCPServer<orgid>` to distinguish multiple environments (e.g., `DataverseMCPServerorgfbb52bb7`).

> **IMPORTANT:** Restart your editor after adding the configuration for MCP tools to become available.

---

## Step 4 — Grant Admin Consent (One-Time Per Tenant)

The MCP client app registration must be granted admin consent on the Azure AD tenant. This requires an **Azure AD Global Admin or Privileged Role Admin**.

Use the client ID that matches your connection method:

| Connection method | Client | App ID |
|---|---|---|
| Direct HTTP config (`"type":"http"`, `.../api/mcp`) | Microsoft GitHub Copilot | `aebc6443-996d-45c2-90f0-388ff96faa56` |
| Local proxy (`npx @microsoft/dataverse`) | Dataverse CLI | `0c412cc3-0dd6-449b-987f-05b053db9457` |

Open this URL in a browser and click **Accept**:

```
https://login.microsoftonline.com/{TENANT_ID}/adminconsent?client_id={CLIENT_ID}
```

Replace `{TENANT_ID}` with your Azure AD tenant ID (find it via `az account show --query tenantId -o tsv` or `pac env who`) and `{CLIENT_ID}` with the app ID from the table.

This is a **one-time** action per tenant — once done, it applies to all Dataverse environments in that tenant.

---

## Step 5 — Enable the MCP Client in the Environment (One-Time Per Environment)

Each environment must explicitly enable your client. The **Microsoft Copilot Studio** client is enabled by default; every other client (including VS Code) must be turned on. This requires the **Power Platform Administrator** role.

### Via Power Platform Admin Center

1. Go to [Power Platform Admin Center](https://admin.powerplatform.microsoft.com/)
2. Select **Manage** → **Environments** → open your environment
3. Click **Settings** in the top toolbar
4. Expand **Product** → click **Features**
5. Under **Dataverse Model Context Protocol**, confirm **Allow MCP clients to interact with Dataverse MCP server** is **On** (On by default). For the `/api/mcp_preview` endpoint, also turn on the **(Preview version)** toggle.
6. Click **Advanced Settings**
7. Open the client record that matches your connection method — **Microsoft GitHub Copilot** (direct HTTP) or **Dataverse CLI** (`npx @microsoft/dataverse` proxy). If it isn't listed, add it manually with any name and the app ID from Step 4.
8. Set **Is Enabled** to **Yes** → **Save & Close**

> Users also need a **Dataverse security role** in the environment — the MCP server enforces row-level security, so a role-less user gets nothing back.

---

## Step 6 — Validate the Connection

After restarting your editor, verify MCP is working:

### Programmatic Validation

```powershell
npx @microsoft/dataverse mcp "https://<org>.crm.dynamics.com" --validate
```

This tests both GA and Preview endpoints, verifies authentication, and reports detailed errors without starting the server.

### In-Editor Test

Ask Copilot: *"List the tables in my Dataverse environment"*

If `list_tables` is called → MCP is connected.
If Copilot falls back to PAC CLI or Web API → check the troubleshooting section.

---

## When to Use MCP vs Web API

| Scenario | Use |
|---|---|
| Quick data query ("how many active accounts?") | **MCP** (`read_query`) |
| Explore schema ("what columns does contact have?") | **MCP** (`describe_table`) |
| Create/update 1-10 records | **MCP** (`create_record`) |
| Create/update 50+ records | **Web API** (`$batch`) |
| Create tables with basic columns | **MCP** (`create_table`) |
| Create relationships, forms, views | **Web API** (see other resources) |
| Add columns to existing tables | **MCP** (`update_table`) or **Web API** |
| Aggregation queries (`$apply`) | **Web API** only |
| Solution export/import | **PAC CLI** |

**Rule of thumb:** MCP for conversational exploration and small CRUD; Web API for schema authoring and bulk operations.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| MCP tools not appearing in Copilot | Editor not restarted after config change | Restart VS Code / reload window |
| Auth error on MCP connect | Admin consent not granted | Run admin consent URL from Step 4 |
| "Client not allowed" error | MCP client not enabled in environment | Enable the client in Advanced Settings → Is Enabled = Yes (Step 5) |
| `list_tables` returns empty | Wrong environment URL | Verify URL matches `pac env who` output |
| `create_record` timeout | Metadata propagation delay | Wait 5s after table/column creation, then retry |
| `read_query` syntax error | Unsupported SQL feature | See SQL limitations above; use Web API `$filter` instead |
| Config file not found | Wrong path | Global: `~/.copilot/mcp-config.json`; Project: `.vscode/mcp.json` |

### Column Name Normalization

MCP normalizes column names: spaces become underscores, names are lowercased. For example, `"Specialty Area"` becomes `cr9ac_specialty_area`. After creating columns via MCP, always verify actual logical names with `describe_table` before using them in Web API calls.
