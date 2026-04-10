# PAC CLI Reference — Code Apps on Power Platform

## Contents

- [Typical Workflows](#typical-workflows)
- [Toolchain Setup](#toolchain-setup)
- [Identity & Environment Configuration](#identity--environment-configuration)
- [Project Initialization](#project-initialization)
- [Data Source Configuration](#data-source-configuration)
- [Dev–Deploy Cycle](#devdeploy-cycle)
- [Solution Transport & Lifecycle](#solution-transport--lifecycle)
- [Utility Commands](#utility-commands)
- [Appendix — Canvas App Migration Commands](#appendix--canvas-app-migration-commands)
This reference covers every `pac` command and npm CLI operation relevant to building, configuring, and shipping Code Apps. Sections are organized by workflow phase rather than by tool namespace.

---

## Typical Workflows

Concrete end-to-end sequences are presented first so individual command details that follow have immediate context.

### End-to-End Development Cycle

```bash
# ── Scaffold ──
npx degit github:microsoft/PowerAppsCodeApps/templates/starter sales-dashboard
cd sales-dashboard && npm install

# ── Authenticate & register ──
pac auth create --deviceCode
pac env select --environment <env-id>
pac code init --displayname "Sales Dashboard"

# ── Wire up data ──
pac code add-data-source --dataset Contacts
pac code add-data-source --dataset Accounts

# ── Iterate locally ──
npm run dev
# Modify files under src/, observe hot-reload in the browser

# ── Ship ──
npm run build
pac code push
```

### Cross-Environment Promotion

```bash
pac auth list                              # Display every saved profile
pac auth select --index 3                  # Activate profile #3
pac env select --environment <target-env>  # Point at the destination org
npm run build
pac code push                              # Publish into that environment
```

---

## Toolchain Setup

### PAC CLI Installation Methods

| Method | Command / Action |
|--------|-----------------|
| VS Code extension *(recommended)* | Install **Power Platform Tools** from the marketplace |
| .NET global tool | `dotnet tool install --global Microsoft.PowerApps.CLI.Tool` |
| Windows MSI installer | Downloadable from Microsoft documentation |

### Standalone npm CLI

The npm package `@microsoft/power-apps-cli` exposes the `power-apps` binary (current release: **0.6.7**).

```bash
npm install -g @microsoft/power-apps-cli
```

> **Note:** `pac code push` works correctly in PAC CLI 2.4+. For older PAC CLI versions,
> `npx power-apps push` (from the `@microsoft/power-apps-cli` npm package) is a fallback.
> The npm CLI manages its own MSAL token cache separately from PAC CLI, which can cause
> cross-tenant token confusion — prefer `pac code push` when available.

### Shell Tab Completion

```bash
pac complete --shell powershell
pac complete --shell bash
pac complete --shell zsh
```

Enabling completion registers argument hints for the active shell session.

---

## Identity & Environment Configuration

### Creating an Auth Profile

```bash
pac auth create
# Opens an interactive browser sign-in (default flow)

pac auth create --deviceCode
# Device-code flow — suitable for headless or remote sessions

pac auth create --applicationId <client-id> --clientSecret <secret> --tenant <tenant-id>
# Service-principal (non-interactive) authentication

pac auth create --cloud UsGov
# Target a sovereign cloud (accepted values: Public, UsGov, UsGovHigh, UsGovDod, China)
```

### Profile Management

```bash
pac auth list                    # Enumerate all saved profiles
pac auth select --index <n>      # Activate a specific profile
pac auth delete --index <n>      # Discard a single profile
pac auth clear                   # Purge every stored profile
pac auth who                     # Print the current identity context
```

### Selecting an Environment

```bash
pac env list                                    # Show every accessible environment
pac env select --environment <env-id-or-url>    # Set the active environment
pac env who                                     # Confirm the current environment
pac env list-settings                           # Retrieve environment-level settings
```

The `--environment` parameter accepts either a GUID or a full `https://` organization URL. When the parameter is omitted, operations target whatever organization the active profile already points to.

---

## Project Initialization

### Scaffolding from Templates

Two official template flavors exist:

**Full-stack starter (recommended)**

```bash
npx degit github:microsoft/PowerAppsCodeApps/templates/starter sales-dashboard
```

Ships with React, Tailwind CSS, TanStack Query, React Router, Zustand, and Radix UI preconfigured.

**Bare-minimum Vite template**

```bash
npx degit github:microsoft/PowerAppsCodeApps/templates/vite sales-dashboard
```

Contains only Vite plus React — nothing else.

### Registering an Application

```bash
pac code init --displayname "Sales Dashboard"
```

The command registers a new Code App record in the active Power Platform environment and writes a local `power.config.json` file.

**Full option set for `pac code init`:**

| Option | Short | Required? | Purpose |
|--------|-------|:---------:|---------|
| `--displayName` | `-n` | Yes | Human-readable name shown in Power Apps |
| `--appUrl` | `-a` | — | Local URL the app serves from |
| `--buildPath` | `-b` | — | Folder containing production build artefacts |
| `--description` | `-d` | — | Free-text description of the application |
| `--environment` | `-env` | — | Override the active Dataverse org for this call |
| `--fileEntryPoint` | `-f` | — | Root file that bootstraps the application |
| `--logoPath` | `-l` | — | Image file used as the app logo |
| `--region` | `-c` | — | Hosting region for the application |

### Post-Scaffold Steps

After cloning a template, the typical bootstrap sequence is:

```bash
cd sales-dashboard
npm install
pac auth create --deviceCode                    # Skip if already signed in
pac env select --environment <env-id>           # Target the correct org
pac code init --displayname "Sales Dashboard"   # Register the app
npm run dev                                     # Launch local dev server
```

---

## Data Source Configuration

PAC CLI **1.51.1+** (December 2025 onward) is required for data-source commands.

### Adding Data Sources

```bash
# Dataverse table
pac code add-data-source -a dataverse -t <table-logical-name>
pac code add-data-source -a dataverse -t account

# Non-tabular connector (e.g., Office 365 Users)
pac code add-data-source -a <apiName> -c <connectionId>

# Tabular connector (e.g., SQL Server, SharePoint)
pac code add-data-source -a <apiName> -c <connectionId> -t <tableId> -d <datasetName>

# SQL stored procedure
pac code add-data-source -a <apiId> -c <connectionId> -d <dataSourceName> -sp <storedProcedureName>

# Solution-aware (connection reference for ALM portability)
pac code add-data-source -a <apiName> -cr <connectionReferenceLogicalName> -s <solutionID>
```

**Flag reference:**

| Option | Purpose |
|--------|---------|
| `-a` | API identifier — e.g., `dataverse`, `shared_sql`, `shared_office365users` |
| `-c` | Connection ID (GUID) that authorises the connector |
| `-t` | Logical name of the target table, or table ID for tabular connectors |
| `-d` | Dataset / data-source name |
| `-sp` | Name of the SQL stored procedure to expose |
| `-cr` | Logical name of a connection reference (enables environment-agnostic ALM) |
| `-s` | Solution ID that owns the connection reference |

### Removing a Data Source

```bash
pac code delete-data-source -a <apiName> -ds <dataSourceName>
```

### Discovery Commands

```bash
pac code list-datasets                 # Enumerate available datasets / connectors
pac code list-tables                   # Show tables within a dataset
pac code list-connection-references    # Display connection references
pac code list-sqlStoredProcedures      # Catalogue SQL stored procedures
pac code list-environment-variables    # Retrieve environment variable definitions
```

### Connection Discovery

```bash
pac connection list
```

The output includes the Connection ID, API name, and connection status for every connection in the active environment. The Connection ID is the value required by the `-c` flag of `add-data-source`.

When no matching connection exists, one can be created at:

`https://make.powerapps.com/environments/<environment-id>/connections` → **+ New connection**

After creation, re-running `pac connection list` surfaces the new ID.

---

## Dev–Deploy Cycle

### Build Pipeline

Standard `package.json` scripts for a Code App:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  }
}
```

The production build executes two stages: TypeScript compilation (`tsc -b`) followed by a Vite production bundle (`vite build`).

**Core dependency matrix:**

| Package | Role | Typical Version |
|---------|------|-----------------|
| `@microsoft/power-apps` | Runtime SDK | ^1.0.3 |
| `@microsoft/power-apps-vite` | Vite plugin | ^1.0.2 |
| `typescript` | Type checking | ~5.x |
| `vite` | Bundler | ^6.x |
| `@vitejs/plugin-react` | React JSX transform | ^4.x |

### Local Connector Proxy

```bash
pac code run
pac code run --port 5173
pac code run --appUrl http://localhost:5173
```

`pac code run` starts a local proxy server that tunnels connector calls (Dataverse, SQL, etc.) so the browser dev build can consume live data without deploying.

| Option | Short | Purpose |
|--------|-------|---------|
| `--appUrl` | `-a` | The local address of the running app |
| `--port` | `-p` | Port the proxy listens on |

### Publishing to an Environment

> `pac code push` works correctly in PAC CLI 2.4+. For older versions, use `npx power-apps push`.

```bash
npm run build
pac code push
```

The push command uploads the build artefacts, publishes a new version to the active environment, and prints the Power Apps URL of the deployed application.

To target a specific unmanaged solution:

```bash
npm run build
pac code push --solutionName FieldServiceExtension
```

### Listing Registered Code Apps

```bash
pac code list-codeapps
```

Returns every Code App record present in the current environment.

---

## Solution Transport & Lifecycle

### Solution Operations

```bash
pac solution list                                         # Enumerate solutions in the org
pac solution export --name FieldServiceExtension --path ./export
pac solution import --path ./FieldServiceExtension.zip
pac solution clone --name FieldServiceExtension           # Clone for .cdsproj editing
pac solution pack --zipfile out.zip --folder ./src
pac solution unpack --zipfile in.zip --folder ./src
pac solution check --path ./FieldServiceExtension.zip     # Static analysis via Solution Checker
```

### Solution-Aware Deployment

```bash
npm run build
pac code push --solutionName FieldServiceExtension
```

Placing the Code App inside a solution enables managed-solution export and promotion through Power Platform Pipelines (Dev → Test → Prod).

### Connection References

```bash
pac code list-connection-references
```

Connection references decouple a connector binding from a specific connection, making deployments portable across environments without hard-coded IDs.

---

## Utility Commands

```bash
pac telemetry enable                     # Opt in to usage telemetry
pac telemetry disable                    # Opt out of usage telemetry
# Alternatively set the environment variable PP_TOOLS_TELEMETRY_OPTOUT=1

pac copilot mcp --run                    # Launch the MCP server for AI-tool integration

pac power-fx repl                        # Open an interactive Power Fx REPL (150+ built-in functions)
```

---

## Appendix — Canvas App Migration Commands

These commands apply to classic canvas (.msapp) applications, not Code Apps. They are documented here for teams migrating or maintaining hybrid estates.

```bash
pac canvas unpack --msapp ./Dashboard.msapp --sources ./src
# Decompose a .msapp binary into .pa.yaml source files (Preview)

pac canvas pack --sources ./src --msapp ./Dashboard.msapp
# Reassemble .pa.yaml sources into a .msapp package (Preview)

pac canvas download --name "Sales Dashboard" --extract-to-directory ./src
# Fetch a canvas app by name and extract its source

pac canvas list
# List all canvas apps visible in the active environment

pac canvas validate --directory ./src
# Run validation rules against .pa.yaml source files
```
