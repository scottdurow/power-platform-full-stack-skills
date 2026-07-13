# Custom APIs and Plugins — Server-Side Logic in Dataverse

## Contents

- [Custom API vs Custom Action (Legacy)](#custom-api-vs-custom-action-legacy)
- [When to Use Custom API Plugins](#when-to-use-custom-api-plugins)
- [Architecture](#architecture)
- [Binding Types](#binding-types)
- [Function vs Action](#function-vs-action)
- [Key Features](#key-features)
- [Custom API Definition](#custom-api-definition)
- [Plugin Project Setup](#plugin-project-setup)
- [Writing a Custom API Plugin](#writing-a-custom-api-plugin)
- [Elevated Privileges (Running as System)](#elevated-privileges-running-as-system)
- [Registration and Deployment](#registration-and-deployment)
- [Calling Custom APIs](#calling-custom-apis)
- [Common Patterns](#common-patterns)
- [Testing and Debugging](#testing-and-debugging)
- [Common Gotchas](#common-gotchas)
- [JSON Handling in Sandbox Plugins](#json-handling-in-sandbox-plugins)
- [Performance and Limits](#performance-and-limits)
Custom APIs are the modern way to define reusable business operations in Dataverse.
They supersede Custom Actions (process-based) and provide a typed, RESTful interface
callable from any client: Code Apps, Power Pages, plugins, Power Automate, JavaScript,
and external code.

Custom API **plugins** are the implementation behind these APIs — small, focused C# units
of work that execute within the Dataverse pipeline transaction. They provide the **only way**
to get true atomic transactions in Dataverse, can run under elevated privileges, and are
callable from Code Apps (via the OData client), Power Pages (via server logic
`InvokeCustomApi`), Power Automate, and any OData/SDK client.

## Custom API vs Custom Action (Legacy)

| Feature | Custom API | Custom Action (Legacy) |
|---|---|---|
| Definition | Stored in Dataverse tables | Workflow Process (XAML) |
| Parameters | Typed, defined in metadata | Workflow arguments |
| Business logic | Plugin code (required) | Workflow steps or plugin |
| Discoverability | Metadata API, $metadata | Process definitions |
| Private option | Yes (hide from other developers) | No |
| Privilege control | Built-in Execute Privilege Name | Manual security checks |
| Function support | Yes (HTTP GET, read-only) | No (POST only) |
| Announcement | 2021, actively developed | Being superseded |

**Recommendation**: Always use Custom APIs for new development. Custom Actions remain
supported but receive no new investment.

## When to Use Custom API Plugins

| Scenario | Why Custom API Plugin |
|---|---|
| **Atomic multi-record operations** | All creates/updates/deletes within the plugin share one DB transaction — if any operation throws, everything rolls back |
| **Elevated privileges** | Plugin can run as a system user (not the calling user), bypassing the caller's security role limitations |
| **Cross-table business logic** | Create parent + children, transfer inventory, approve workflows — all atomically |
| **Encapsulated server logic** | Hide complex business rules behind a clean API contract with typed parameters |
| **Reusable across channels** | Same API callable from Code Apps, Power Pages, Power Automate, external integrations |

### When NOT to Use

- **Long-running operations** — 2-minute timeout for synchronous execution. Offload to async plugins, Power Automate, or Azure Functions.
- **Simple CRUD** — If you're just creating or updating a single record, use direct OData calls.
- **External API calls** — Sandbox plugins have restricted network access. Use Power Automate or Azure Functions for external integrations, or call from Power Pages server logic `HttpClient`.
- **File operations** — No file system access in sandbox.

## Architecture

```
Code App (React SPA)                  Power Pages (React SPA)
  │                                     │
  │ sendODataRequest(POST,              │ Server.Connector.Dataverse
  │   "cnt_ProcessOrder",               │   .InvokeCustomApi("post",
  │   { OrderId: "...", ... })          │     "cnt_ProcessOrder", payload)
  │                                     │
  ▼                                     ▼
Dataverse Web API ──────────────────────────
  │
  │  POST /api/data/v9.2/cnt_ProcessOrder
  │
  ▼
┌──────────────────────────────────────────┐
│           Custom API Definition          │
│  uniquename: cnt_ProcessOrder            │
│  bindingtype: 0 (Global)                 │
│  isfunction: false (Action = POST)       │
│  plugintypeid → ProcessOrderPlugin       │
└──────────────────────────────────────────┘
  │
  ▼
┌──────────────────────────────────────────┐
│     C# Plugin (MainOperation Stage 30)   │
│                                          │
│  IOrganizationService operations         │
│  ALL execute in ONE DB transaction       │
│  ─────────────────────────────────       │
│  ● Create parent record                 │
│  ● Create child records                 │
│  ● Update inventory                     │
│  ● Any failure → entire TX rolls back   │
└──────────────────────────────────────────┘
```

## Binding Types

### Global (Unbound) — `bindingtype: 0`

- Not tied to any specific table
- Called directly by name: `POST /api/data/v9.2/cnt_MyCustomApi`
- Use for cross-table operations, utility functions, or business processes
  that span multiple tables

### Entity (Bound) — `bindingtype: 1`

- Tied to a specific table
- Called in the context of a single record
- Appears as an action on the entity in the $metadata document
- Call syntax: `POST /api/data/v9.2/cnt_projects({id})/Microsoft.Dynamics.CRM.cnt_MyBoundApi`
- The bound entity reference is available as `context.InputParameters["Target"]` in the plugin
- Use when the operation logically belongs to one table (e.g., "approve this record")

### EntityCollection (Bound) — `bindingtype: 2`

- Tied to a collection of a specific table
- Returns or operates on multiple records
- Call syntax: `POST /api/data/v9.2/cnt_projects/Microsoft.Dynamics.CRM.cnt_MyCollectionApi`
- Use for batch operations on a table (e.g., "recalculate all scores")

## Function vs Action

### Function (HTTP GET, Read-Only)

- Set `isfunction: true`
- Input parameters are passed as **URL parameters** (query string)
- Must NOT modify data (read-only semantics)
- Called with HTTP GET
- Example: `GET /api/data/v9.2/cnt_CalculateScore(PlayerId='{guid}')`
- Use for: retrieving computed values, validation checks, status queries

### Action (HTTP POST, Modifies Data)

- Set `isfunction: false`
- Input parameters are passed in the **request body as JSON**
- Can create, update, or delete data
- Called with HTTP POST
- Example: `POST /api/data/v9.2/cnt_SubmitApplication` with JSON body
- Use for: business operations, state changes, multi-step processes

**Rule:** If the operation writes data, it MUST be an Action (POST). Functions are read-only.

## Key Features

### Private APIs

- Set `isprivate: true` to hide from other developers
- Private APIs do not appear in $metadata or API documentation
- Other developers cannot discover or call them
- Not a security boundary — they can still be called if the name is known
- Use for internal implementation details that should not be public contracts

### Execute Privilege Name

- Define a custom privilege name via `executeprivilegename` that controls who can call the API
- Users without the privilege get an "Insufficient privilege" error
- Create a matching privilege in a security role and assign to users
- If not set, any authenticated user with basic access can call the API
- Combine with elevated privileges: restrict WHO can call the API via the privilege,
  then use SYSTEM internally for the actual operations

### Execution Stage

- Custom API plugins execute at **Stage 30 (MainOperation)** — the only stage available
- This is the main pipeline transaction — all IOrganizationService calls participate in it
- Other plugins can only hook into Pre/Post validation or Pre/Post operation stages
- The Custom API plugin IS the operation, not a hook around it

### AllowedCustomProcessingStepType

| Value | Meaning | When to Use |
|---|---|---|
| 0 | None — no additional processing steps allowed | Default. Operation should not be customizable — only your plugin runs |
| 1 | Async Only — other plugins can register async steps | Allow others to react after the operation (business events pattern) |
| 2 | Sync and Async — other plugins can register sync or async steps | Allow others to modify/cancel the operation (fully extensible) |

## Custom API Definition

### Create via Web API

```http
POST /customapis
MSCRM.SolutionUniqueName: {solution}

{
  "uniquename": "cnt_ProcessOrder",
  "name": "cnt_ProcessOrder",
  "displayname": "Process Order",
  "description": "Atomically confirms an order, creates line items, and adjusts inventory",
  "bindingtype": 0,
  "boundentitylogicalname": null,
  "isfunction": false,
  "isprivate": false,
  "allowedcustomprocessingsteptype": 0,
  "executeprivilegename": null,
  "plugintypeid@odata.bind": "/plugintypes({plugin-type-guid})"
}
```

### Request Parameters

```http
POST /customapirequestparameters
MSCRM.SolutionUniqueName: {solution}

{
  "uniquename": "OrderId",
  "name": "OrderId",
  "displayname": "Order ID",
  "description": "The GUID of the order to process",
  "type": 12,
  "isoptional": false,
  "logicalentityname": null,
  "CustomAPIId@odata.bind": "/customapis({api-guid})"
}
```

### Response Properties

```http
POST /customapiresponseproperties
MSCRM.SolutionUniqueName: {solution}

{
  "uniquename": "Success",
  "name": "Success",
  "displayname": "Success",
  "description": "Whether the operation succeeded",
  "type": 0,
  "logicalentityname": null,
  "CustomAPIId@odata.bind": "/customapis({api-guid})"
}
```

### Parameter Type Codes

| Code | Type | Description |
|---|---|---|
| 0 | Boolean | true/false |
| 1 | DateTime | Date and time |
| 2 | Decimal | Decimal number |
| 3 | Entity | Single record (full entity) |
| 4 | EntityCollection | Collection of records |
| 5 | EntityReference | Reference to a record (table + GUID) |
| 6 | Float | Floating-point number |
| 7 | Integer | Whole number |
| 8 | Money | Currency value |
| 9 | Picklist | Choice/option set value |
| 10 | String | Text |
| 11 | StringArray | Array of strings |
| 12 | Guid | Unique identifier |

**`logicalentityname`**: Set this when the parameter type is Entity (3), EntityCollection (4),
or EntityReference (5) to specify which table the entity parameter refers to. Leave null for
other parameter types.

### OData Type Mapping

When calling Custom APIs via Xrm.WebApi `execute()` or building function URLs,
you must use the correct OData EDM type names:

| Code | Type | OData EDM Type | structuralProperty |
|---|---|---|---|
| 0 | Boolean | `Edm.Boolean` | PrimitiveType (1) |
| 1 | DateTime | `Edm.DateTimeOffset` | PrimitiveType (1) |
| 2 | Decimal | `Edm.Decimal` | PrimitiveType (1) |
| 3 | Entity | `mscrm.{tablename}` | EntityType (5) |
| 4 | EntityCollection | `Collection(mscrm.crmbaseentity)` | Collection (4) |
| 5 | EntityReference | `mscrm.{tablename}` | EntityType (5) |
| 6 | Float | `Edm.Double` | PrimitiveType (1) |
| 7 | Integer | `Edm.Int32` | PrimitiveType (1) |
| 8 | Money | `Edm.Decimal` | PrimitiveType (1) |
| 9 | Picklist | `Edm.Int32` | PrimitiveType (1) |
| 10 | String | `Edm.String` | PrimitiveType (1) |
| 11 | StringArray | `Collection(Edm.String)` | Collection (4) |
| 12 | Guid | `Edm.Guid` | PrimitiveType (1) |

Note: Money maps to `Edm.Decimal` (not a special money type). Picklist maps to `Edm.Int32`
(use the integer option set value, not a label). Entity and EntityReference both use
`mscrm.{tablename}` as the type name (e.g., `mscrm.account`).

### Create via Solution Files (ALM)

For source-controlled ALM, define Custom APIs as XML files in the solution:

```
customapis/
  cnt_ProcessOrder/
    customapi.xml
    customapirequestparameters/
      OrderId/
        customapirequestparameter.xml
      LineItemsJson/
        customapirequestparameter.xml
    customapiresponseproperties/
      Success/
        customapiresponseproperty.xml
      ConfirmationNumber/
        customapiresponseproperty.xml
```

**customapi.xml:**

```xml
<customapi uniquename="cnt_ProcessOrder">
  <allowedcustomprocessingsteptype>0</allowedcustomprocessingsteptype>
  <bindingtype>0</bindingtype>
  <boundentitylogicalname />
  <description default="Atomically process an order">
    <label description="Atomically process an order" languagecode="1033" />
  </description>
  <displayname default="Process Order">
    <label description="Process Order" languagecode="1033" />
  </displayname>
  <iscustomizable>0</iscustomizable>
  <executeprivilegename />
  <isfunction>0</isfunction>
  <isprivate>0</isprivate>
  <name>cnt_ProcessOrder</name>
  <plugintypeid>
    <plugintypeexportkey>{plugin-type-export-key-guid}</plugintypeexportkey>
  </plugintypeid>
</customapi>
```

### Other Creation Methods

Custom APIs can also be created via:

- **Power Apps Maker Portal** — Navigate to Tables > Custom API in the default solution.
  Create records directly in the Custom API, Request Parameter, and Response Property tables.
- **Plugin Registration Tool (PRT)** — Visual Studio-based GUI tool that can create Custom API
  definitions alongside plugin registration. `pac plugin push` works for *updating* an
  already-registered assembly, but for **initial** registration in agent/CI contexts prefer the
  Web API direct-registration path (see Registration and Deployment section below).

## Plugin Project Setup

### Scaffold with PAC CLI

```bash
# Initialize plugin project (targets .NET Framework 4.6.2).
# There is NO --namespace flag: the project name and root namespace are taken from
# the DIRECTORY name. Signing is ON by default (see "Strong-Name Signing" below).
mkdir Contoso.Plugins && cd Contoso.Plugins
pac plugin init

# Generated project structure:
# ├── Contoso.Plugins.csproj   (SignAssembly + AssemblyOriginatorKeyFile already wired)
# ├── Contoso.Plugins.snk      (strong-name key — generated for you; keep it, see below)
# ├── PluginBase.cs            (generated base class)
# ├── Plugin1.cs               (template — rename/replace)
# ├── .gitignore               (scaffold's own ignore list; leaves the .snk tracked)
# └── .vscode/tasks.json       (dotnet build/watch tasks)
```

### Strong-Name Signing (automatic — do not hand-roll a key)

Dataverse sandbox isolation **rejects unsigned assemblies** — registration fails with
`0x8004416c` *"Public assembly must have public key token."* **`pac plugin init` already handles
this:** it generates a `.snk`, signs the assembly by default (`--skip-signing` defaults to
`false`), and wires the key into the generated `.csproj` — no extra step required:

```xml
<PropertyGroup>
  <SignAssembly>true</SignAssembly>
  <AssemblyOriginatorKeyFile>Contoso.Plugins.snk</AssemblyOriginatorKeyFile>
</PropertyGroup>
```

- **Never run `sn -k` to create a key, and never pass `--skip-signing`.** `pac plugin init` already
  emitted the `.snk`; keep that one file for the life of the assembly so every build produces the
  **same** public key token. A second, hand-made key changes the token and triggers an
  assembly-name/key collision on re-registration (see Troubleshooting).
- To share **one** key across several plugin projects, point the scaffold at an existing file
  instead: `pac plugin init --signing-key-file-path ..\shared\MyKey.snk`.

> Keep the same `.snk` for the life of the assembly. In **your plugin project**, commit it alongside
> the code — a strong-name key is an assembly identity, not a security secret — so every clone and CI
> build reproduces the same public key token. (This is about *your* plugin repo; it does not apply to
> this skills repo, whose `.gitignore` excludes `*.snk`.) Build the project exactly as scaffolded —
> the signing is already correct.

### Required NuGet Packages

The `pac plugin init` template includes the necessary SDK references. Key packages:

| Package | Purpose |
|---|---|
| `Microsoft.CrmSdk.CoreAssemblies` | `IPlugin`, `IOrganizationService`, `Entity`, etc. |

**Do NOT reference** `Microsoft.PowerPlatform.Dataverse.Client` in plugin projects —
that's for external client apps, not sandbox plugins.

### Build

```bash
dotnet build -c Release
# Output: bin/Release/net462/Contoso.Plugins.dll
```

## Writing a Custom API Plugin

Custom API plugins execute at **Stage 30 (MainOperation)** — the only stage available
for Custom APIs. The plugin IS the operation, not a hook around it.

### Basic Structure

```csharp
using System;
using System.ServiceModel;
using Microsoft.Xrm.Sdk;
using Microsoft.Xrm.Sdk.Query;

namespace Contoso.Plugins
{
    /// <summary>
    /// Plugin for the cnt_ProcessOrder Custom API.
    /// Runs at MainOperation (Stage 30) inside a DB transaction.
    /// </summary>
    public class ProcessOrderPlugin : IPlugin
    {
        public void Execute(IServiceProvider serviceProvider)
        {
            var context = (IPluginExecutionContext)
                serviceProvider.GetService(typeof(IPluginExecutionContext));
            var trace = (ITracingService)
                serviceProvider.GetService(typeof(ITracingService));
            var serviceFactory = (IOrganizationServiceFactory)
                serviceProvider.GetService(typeof(IOrganizationServiceFactory));

            // ELEVATED PRIVILEGES: Pass null to run as SYSTEM user
            // Pass context.UserId to run as calling user
            // Pass context.InitiatingUserId for the original user
            IOrganizationService service = serviceFactory.CreateOrganizationService(null);

            try
            {
                trace.Trace("ProcessOrderPlugin: Starting execution");

                // Read input parameters from the Custom API request
                var orderId = (Guid)context.InputParameters["OrderId"];
                var lineItems = (string)context.InputParameters["LineItemsJson"];

                // --- All operations below are in ONE transaction ---

                // 1. Update order status
                var orderUpdate = new Entity("cnt_order", orderId);
                orderUpdate["cnt_status"] = new OptionSetValue(100000001); // Confirmed
                orderUpdate["cnt_confirmedon"] = DateTime.UtcNow;
                service.Update(orderUpdate);

                trace.Trace("Order {0} status updated to Confirmed", orderId);

                // 2. Create line items (example: deserialize JSON array)
                // In practice, use a simple JSON parser or pass as EntityCollection
                // For simplicity, showing single-item creation
                var lineItem = new Entity("cnt_orderline");
                lineItem["cnt_order"] = new EntityReference("cnt_order", orderId);
                lineItem["cnt_productname"] = "Example Product";
                lineItem["cnt_quantity"] = 5;
                lineItem["cnt_unitprice"] = new Money(29.99m);
                var lineItemId = service.Create(lineItem);

                trace.Trace("Created line item {0}", lineItemId);

                // 3. Update inventory (debit stock)
                // ... additional transactional operations ...

                // Set output parameters
                context.OutputParameters["Success"] = true;
                context.OutputParameters["ConfirmationNumber"] = $"ORD-{orderId:N}";

                trace.Trace("ProcessOrderPlugin: Completed successfully");
            }
            catch (InvalidPluginExecutionException)
            {
                throw; // Already user-friendly — re-throw as-is
            }
            catch (FaultException<OrganizationServiceFault> ex)
            {
                trace.Trace("Org service fault: {0}", ex.Detail.Message);
                throw new InvalidPluginExecutionException(
                    "Order processing failed. Please try again or contact support.", ex);
            }
            catch (Exception ex)
            {
                trace.Trace("Unexpected error: {0}\n{1}", ex.Message, ex.StackTrace);
                throw new InvalidPluginExecutionException(
                    "An unexpected error occurred processing the order.", ex);
            }
        }
    }
}
```

### Key Plugin Rules

1. **2-minute timeout** — Synchronous plugins must complete within 2 minutes. Keep operations small and focused.
2. **Throw `InvalidPluginExecutionException`** for user-facing errors. All other exceptions produce generic "Business Process Error" messages.
3. **Stateless classes** — Never use static variables for state. Plugin instances are cached and reused. Everything goes in `Execute()`.
4. **No parallel/async code** — No `Task.Run()`, `Parallel.ForEach()`, or `async/await`. These cause connection corruption and SQL errors in the sandbox.
5. **No `ExecuteTransactionRequest` inside plugins** — The plugin already runs in a transaction. Nesting transactions via `ExecuteTransactionRequest` is not supported and will error.
6. **No `ExecuteMultipleRequest` inside plugins** — Use individual service calls. Batch requests inside plugins are an anti-pattern.
7. **Assembly size limit: 16 MB** — Keep dependencies minimal.

## Elevated Privileges (Running as System)

The critical line for elevated privileges is the `CreateOrganizationService` call:

```csharp
// Run as SYSTEM — full privileges, ignores calling user's security roles
IOrganizationService service = serviceFactory.CreateOrganizationService(null);

// Run as the calling user (respects their security roles)
IOrganizationService service = serviceFactory.CreateOrganizationService(context.UserId);

// Run as the original initiating user (even through impersonation chains)
IOrganizationService service = serviceFactory.CreateOrganizationService(context.InitiatingUserId);
```

**When to use `null` (SYSTEM):**

- The Custom API needs to read/write tables the calling user doesn't have access to
- Power Pages calls where the external user has minimal Dataverse permissions
- Code Apps where the app user shouldn't have direct table write access
- Administrative operations (audit logging, counter updates, cross-BU operations)

**When to use `context.UserId`:**

- You want the operation to respect the caller's security roles
- The operation should fail if the user lacks permissions
- Audit trail should show the actual user who performed the action

**Security note:** Even when using `null` for SYSTEM execution, the Custom API's
`ExecutePrivilegeName` property still controls WHO can call the API. Combine both:
restrict who can invoke the API via the privilege, then use SYSTEM internally
for the actual operations.

## Registration and Deployment

### Register Assembly

> **Prerequisite — the assembly MUST be strong-name signed.** Dataverse sandbox isolation rejects unsigned assemblies with `0x8004416c` *"Public assembly must have public key token."* A project scaffolded with `pac plugin init` is already signed (generated `.snk` + `<SignAssembly>true</SignAssembly>` in the `.csproj`), so it is ready to register — just don't pass `--skip-signing` or delete the `.snk`. This applies to every registration path below.

```bash
# Push plugin assembly to Dataverse
pac plugin push --pluginAssembly bin/Release/net462/Contoso.Plugins.dll
```

- **`pac plugin push` is not reliable for *initial* registration in agent/CI contexts.** It frequently fails with *"A required argument --pluginId is missing"* because it expects to **update** an assembly that already exists. Treat it as **update-only** for automated runs. For first-time registration without an interactive Plugin Registration Tool, use **"Register via the Web API directly"** below (or import a solution that already contains the signed assembly).
- When it does work: isolation mode is Sandbox (required for online) and location is Database — both automatic. Requires an active `pac auth` connection to the target environment.
- After pushing, query plugin types to get the GUID for linking to the Custom API:

```http
GET /api/data/v9.2/plugintypes?$filter=assemblyname eq 'Contoso.Plugins'&$select=plugintypeid,name
```

### Register via the Web API directly (no PAC CLI / PRT)

**When this applies:** you're registering from a script- or agent-driven context with **no Plugin Registration Tool** and no interactive Visual Studio, OR `pac plugin push` can't be used (e.g. it demands `--pluginId` for an update, or you must control isolation mode / signing explicitly). This is the pure-REST equivalent of the `pac plugin push` step above. Dataverse does **not** auto-discover `IPlugin` types from an uploaded assembly, so each type is POSTed explicitly. The assembly **must be strong-name signed** (e.g. a reused `.snk`) — sandbox isolation rejects unsigned assemblies.

```powershell
# 1. Plugin assembly — content is base64 of the built DLL; isolationmode 2 = Sandbox (required online)
$dllBytes = [System.IO.File]::ReadAllBytes("bin/Release/net462/Contoso.Plugins.dll")
$body = @{
    name          = "Contoso.Plugins"
    content       = [System.Convert]::ToBase64String($dllBytes)
    isolationmode = 2            # 2 = Sandbox, 1 = None (on-prem only)
    sourcetype    = 0            # 0 = Database
} | ConvertTo-Json
# POST for FIRST registration; PATCH pluginassemblies(<id>) to update the DLL later
Invoke-RestMethod -Method Post -Uri "$base/pluginassemblies" -Headers $headers -Body $body -ContentType application/json

# 2. Plugin type — one POST per IPlugin class (Dataverse does NOT auto-discover them)
$body = @{
    typename                      = "Contoso.Plugins.ProcessOrderPlugin"
    friendlyname                  = "ProcessOrderPlugin"
    "pluginassemblyid@odata.bind" = "/pluginassemblies($assemblyId)"
} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/plugintypes" -Headers $headers -Body $body -ContentType application/json

# 3. Custom API — bindingtype 0 = unbound/global, isfunction=false = Action (POST)
$body = @{
    uniquename                = "cnt_ProcessOrder"
    name                      = "cnt_ProcessOrder"
    displayname               = "Process Order"
    bindingtype               = 0
    isfunction                = $false
    "PluginTypeId@odata.bind" = "/plugintypes($pluginTypeId)"   # PascalCase nav property (see gotchas)
} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/customapis" -Headers $headers -Body $body -ContentType application/json

# 4. Request parameters (type 10 = String) + 5. response properties — one POST each, bound to the API:
#    customapirequestparameter: uniquename, name, type, isoptional, "CustomAPIId@odata.bind"=/customapis($apiId)
#    customapiresponseproperty:  uniquename, name, type,            "CustomAPIId@odata.bind"=/customapis($apiId)
```

For a plugin registered against a **message** (not a Custom API), each step also needs an
`sdkmessageprocessingstep` whose `sdkmessagefilterid` you look up first:

```http
GET /sdkmessagefilters?$filter=_sdkmessageid_value eq '{msgId}' and primaryobjecttypecode eq '{table}'
```

**Web API registration gotchas:**

- **`PluginTypeId@odata.bind` / `CustomAPIId@odata.bind` are PascalCase and case-sensitive** — the lowercase `plugintypeid@odata.bind` form is silently rejected.
- **`customapirequestparameter.isoptional` is create-only** — a later PATCH is ignored; delete + recreate the parameter to change it.
- **`customapiresponseproperty.description` is capped at 100 chars** — longer values 400.
- **Assembly-name collision:** if a `pluginassemblies` row already exists with the same `name` but a *different signing key* (e.g. from another project), you cannot update it — either delete the old row (after removing its dependent plugintypes/steps) or give this assembly a unique `<AssemblyName>`.
- **Filter `plugintypes` by `_pluginassemblyid_value eq <guid>`**, not `contains(typename, …)` — the latter matches thousands of built-in Microsoft types.

### Link Plugin to Custom API

After registering the assembly, the plugin type is available in Dataverse.
Set the Custom API's `plugintypeid` to link them:

```http
PATCH /customapis({api-guid})
{
  "plugintypeid@odata.bind": "/plugintypes({plugin-type-guid})"
}
```

Or set it during Custom API creation (shown above).

### Add to Solution

You MUST add BOTH the plugin assembly AND all SDK Message Processing Steps to the solution.
If you only add the assembly, the steps will not be exported/imported and the plugin will
not fire in target environments.

**Step 1 — Add the Plugin Assembly (ComponentType 91):**

```http
POST [org-url]/api/data/v9.2/AddSolutionComponent
{
  "ComponentId": "{assembly-guid}",
  "ComponentType": 91,
  "SolutionUniqueName": "YourSolution",
  "AddRequiredComponents": true
}
```

**Step 2 — Add each SDK Message Processing Step (ComponentType 92):**

Query the steps registered against your plugin type:

```http
GET /api/data/v9.2/sdkmessageprocessingsteps?$filter=_plugintypeid_value eq '{plugin-type-guid}'&$select=sdkmessageprocessingstepid,name
```

Then add each step to the solution:

```http
POST [org-url]/api/data/v9.2/AddSolutionComponent
{
  "ComponentId": "{step-guid}",
  "ComponentType": 92,
  "SolutionUniqueName": "YourSolution",
  "AddRequiredComponents": true
}
```

Component types: 91 = Plugin Assembly, 92 = SDK Message Processing Step

### Update Workflow

When updating plugin code:

1. Build the new assembly
2. Run `pac plugin push --pluginAssembly bin/Release/net462/Contoso.Plugins.dll` again
3. The command detects the existing assembly by name and updates it in place
4. No need to re-register steps — the Custom API link persists

## Calling Custom APIs

### From Code Apps

Code Apps don't have native Custom API support in the generated SDK yet.
Use the **OData client** (`sendODataRequest`) from `delegate-queries.md`:

```typescript
// services/dataverse/customApiClient.ts
import {
  getODataClient,
  getInstanceUrl,
  getAuthToken,
  sendODataRequest,
  parseJsonResponse,
} from "./odataClient";

/**
 * Call a Dataverse Custom API (unbound action) from a Code App.
 * Uses the low-level OData client to POST to the Custom API endpoint.
 */
export async function callCustomApi<TResponse>(
  apiName: string,
  parameters: Record<string, unknown>,
): Promise<TResponse> {
  const client = await getODataClient();
  const token = await getAuthToken(client);
  const instanceUrl = await getInstanceUrl();
  const apiBase = `${instanceUrl}/api/data/v9.2`;

  const url = `${apiBase}/${apiName}`;
  const body = JSON.stringify(parameters);

  const result = await sendODataRequest(client, token, apiBase, url, "POST", body);
  return parseJsonResponse(result) as TResponse;
}

/**
 * Call a Dataverse Custom API bound to a specific entity record.
 */
export async function callBoundCustomApi<TResponse>(
  entitySetName: string,
  recordId: string,
  apiName: string,
  parameters: Record<string, unknown>,
): Promise<TResponse> {
  const client = await getODataClient();
  const token = await getAuthToken(client);
  const instanceUrl = await getInstanceUrl();
  const apiBase = `${instanceUrl}/api/data/v9.2`;

  const url = `${apiBase}/${entitySetName}(${recordId})/Microsoft.Dynamics.CRM.${apiName}`;
  const body = JSON.stringify(parameters);

  const result = await sendODataRequest(client, token, apiBase, url, "POST", body);
  return parseJsonResponse(result) as TResponse;
}
```

#### Usage in a Service

```typescript
// services/orderService.ts
import { callCustomApi } from "./dataverse/customApiClient";

interface ProcessOrderResponse {
  Success: boolean;
  ConfirmationNumber: string;
}

export async function processOrder(
  orderId: string,
  lineItemsJson: string,
): Promise<ProcessOrderResponse> {
  return callCustomApi<ProcessOrderResponse>("cnt_ProcessOrder", {
    OrderId: orderId,
    LineItemsJson: lineItemsJson,
  });
}
```

### From Power Pages Server Logic

Power Pages server logic can invoke Custom APIs via `InvokeCustomApi`:

```javascript
// Server logic: process-order
function post() {
  try {
    const payload = Server.Context.Body;

    // Delegate to C# plugin — all Dataverse ops inside are transactional
    const result = Server.Connector.Dataverse.InvokeCustomApi(
      "post",
      "cnt_ProcessOrder",
      payload
    );

    if (!result.IsSuccessStatusCode) {
      Server.Logger.Error("Custom API failed: " + result.ReasonPhrase);
      return JSON.stringify({
        success: false,
        error: result.ServerErrorMessage || result.ReasonPhrase,
      });
    }

    return result.Body;
  } catch (err) {
    Server.Logger.Error("Custom API call failed: " + err.message);
    return JSON.stringify({ success: false, error: err.message });
  }
}
```

#### Calling Bound Actions from Server Logic

```javascript
// Bound to a specific record
Server.Connector.Dataverse.InvokeCustomApi(
  "post",
  "cnt_orders(00000000-0000-0000-0000-000000000001)/Microsoft.Dynamics.CRM.cnt_ApproveOrder",
  '{ "ApproverNotes": "Approved by finance" }'
);
```

#### Calling Functions (GET) from Server Logic

```javascript
// Unbound function — parameters in URL
Server.Connector.Dataverse.InvokeCustomApi(
  "get",
  "cnt_CalculateShipping(OrderId='" + orderId + "')"
);
```

### From Web API (JavaScript / External Code)

#### Action (POST)

```javascript
// Unbound action
const response = await fetch(
    `${orgUrl}/api/data/v9.2/cnt_CalculatePlayerRanking`,
    {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
            "OData-Version": "4.0"
        },
        body: JSON.stringify({
            "PlayerId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
        })
    }
);
const result = await response.json();
console.log(result.NewRanking);
```

#### Function (GET)

Function parameters are passed **in the URL**, not the body. Use parameter aliases for clean URLs:

```javascript
// Unbound function — simple parameter (inline)
const response = await fetch(
    `${orgUrl}/api/data/v9.2/cnt_GetPlayerStats(PlayerId='${playerId}')`,
    {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${token}`,
            "OData-Version": "4.0"
        }
    }
);
const result = await response.json();

// Unbound function — using parameter aliases (recommended for complex values)
// Pattern: FunctionName(Param1=@p0,Param2=@p1)?@p0=value1&@p1=value2
const response2 = await fetch(
    `${orgUrl}/api/data/v9.2/cnt_SearchRecords(Query=@p0,MaxResults=@p1)?@p0='search term'&@p1=25`,
    {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${token}`,
            "OData-Version": "4.0"
        }
    }
);
```

**Function parameter encoding rules:**

- **Strings**: Wrap in single quotes, escape internal quotes by doubling: `'it''s a test'`
- **GUIDs**: Plain string, no quotes: `PlayerId=a1b2c3d4-...`
- **Dates**: ISO 8601 format: `AsOfDate=2024-01-15T00:00:00.000Z`
- **Booleans**: Lowercase `true` or `false`
- **Integers/Floats**: Bare numbers: `Count=42`, `Rate=3.14`
- **Decimals**: Suffix with `m` to avoid `Edm.Single cannot be converted to Edm.Decimal` error: `Amount=123.45m`
- **StringArrays**: JSON-encoded: `Tags=['"a","b"']`
- **EntityReferences**: Use `@odata.id` format: `Customer={"@odata.id":"accounts(guid)"}`

#### Bound Action

```javascript
// Action bound to a specific record
// The bound entity is in the URL path, NOT in the request body
const response = await fetch(
    `${orgUrl}/api/data/v9.2/cnt_players(${playerId})/Microsoft.Dynamics.CRM.cnt_ApprovePlayer`,
    {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
            "OData-Version": "4.0"
        },
        body: JSON.stringify({
            // Only non-bound parameters go in the body.
            // The bound entity reference is derived from the URL path.
            "ApproverNotes": "Approved by finance"
        })
    }
);

// Bound function — entity in URL, parameters in query string
// GET /api/data/v9.2/cnt_players({id})/Microsoft.Dynamics.CRM.cnt_GetPlayerStats(Season=@p0)?@p0=2024
```

#### Entity and EntityReference Parameters in Action Bodies

When passing Entity or EntityReference typed parameters in POST (Action) bodies,
use the `@odata.type` annotation:

```javascript
// EntityReference parameter in an Action body
const response = await fetch(
    `${orgUrl}/api/data/v9.2/cnt_TransferOwnership`,
    {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
            "OData-Version": "4.0"
        },
        body: JSON.stringify({
            "SourceAccount": {
                "@odata.type": "Microsoft.Dynamics.CRM.account",
                "accountid": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
            },
            "NewOwner": {
                "@odata.type": "Microsoft.Dynamics.CRM.systemuser",
                "systemuserid": "b2c3d4e5-f6a7-8901-bcde-f12345678901"
            }
        })
    }
);
```

### From Xrm.WebApi (Model-Driven App Form Scripts)

The `Xrm.WebApi.online.execute()` method requires a request object with `getMetadata()`
that returns the operation type, name, bound parameter, and typed parameter definitions.

```javascript
// Unbound Action — all parameter types example
var request = {
    PlayerId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    Amount: 29.99,
    IsUrgent: true,
    getMetadata: function() {
        return {
            boundParameter: null,
            operationType: 0,  // 0 = Action, 1 = Function
            operationName: "cnt_CalculatePlayerRanking",
            parameterTypes: {
                "PlayerId": {
                    typeName: "Edm.Guid",
                    structuralProperty: 1  // PrimitiveType
                },
                "Amount": {
                    typeName: "Edm.Decimal",
                    structuralProperty: 1  // PrimitiveType
                },
                "IsUrgent": {
                    typeName: "Edm.Boolean",
                    structuralProperty: 1  // PrimitiveType
                }
            }
        };
    }
};

Xrm.WebApi.online.execute(request).then(
    function(response) { return response.json(); }
).then(function(result) {
    console.log("New ranking: " + result.NewRanking);
});
```

```javascript
// Bound Action — entity reference in getMetadata
var boundRequest = {
    entity: { entityType: "cnt_player", id: playerId },
    ApproverNotes: "Approved",
    getMetadata: function() {
        return {
            boundParameter: "entity",
            operationType: 0,  // Action
            operationName: "cnt_ApprovePlayer",
            parameterTypes: {
                "entity": {
                    typeName: "mscrm.cnt_player",
                    structuralProperty: 5  // EntityType
                },
                "ApproverNotes": {
                    typeName: "Edm.String",
                    structuralProperty: 1
                }
            }
        };
    }
};
```

**structuralProperty values:** 1 = PrimitiveType, 4 = Collection, 5 = EntityType

### From Power Automate

1. Add a "Perform an unbound action" step (or "bound action" for entity-bound)
2. Select the Custom API by name from the action list
3. Fill in the input parameters
4. Use the output properties in subsequent steps

### From Other Plugins (C#)

```csharp
var request = new OrganizationRequest("cnt_CalculatePlayerRanking");
request["PlayerId"] = new Guid("a1b2c3d4-e5f6-7890-abcd-ef1234567890");
var response = service.Execute(request);
int newRanking = (int)response["NewRanking"];
```

## Common Patterns

> **CRITICAL — Concurrency Analysis (NON-NEGOTIABLE)**
>
> Before implementing ANY Custom API plugin that reads a value, makes a decision based on
> it, and then writes (read-check-write), you MUST ask: **"Can two users hit this API at
> the same time for the same record?"** If yes, the plugin has a race condition — the DB
> transaction alone does NOT prevent it because reads don't acquire locks.
>
> **Example race condition:**
>
> 1. Call A reads count=19, capacity=20 → passes check
> 2. Call B reads count=19, capacity=20 → passes check
> 3. Call A creates record, updates count to 20
> 4. Call B creates record, updates count to 20 → capacity exceeded (21 records, count shows 20)
>
> **Fix:** Use **Pattern 4 (Update-as-Lock)** below. Write to a lock column FIRST to
> acquire a row-level DB lock, THEN read and check. The second concurrent call blocks
> on the lock update until the first transaction commits.
>
> Any operation involving limited capacity, inventory, reservations, approvals with
> quotas, or similar bounded resources MUST use the update-as-lock pattern. If the
> schema doesn't have a lock column yet, add one (`{prefix}_lock`, type: Single Line Text).

### Pattern 1: Create Parent + Children Atomically

```csharp
public class CreateOrderWithLinesPlugin : IPlugin
{
    public void Execute(IServiceProvider serviceProvider)
    {
        var context = (IPluginExecutionContext)
            serviceProvider.GetService(typeof(IPluginExecutionContext));
        var trace = (ITracingService)
            serviceProvider.GetService(typeof(ITracingService));
        var serviceFactory = (IOrganizationServiceFactory)
            serviceProvider.GetService(typeof(IOrganizationServiceFactory));
        var service = serviceFactory.CreateOrganizationService(null); // SYSTEM

        try
        {
            var orderName = (string)context.InputParameters["OrderName"];
            var customerRef = (EntityReference)context.InputParameters["CustomerId"];
            var lineItemsJson = (string)context.InputParameters["LineItemsJson"];

            // Create parent order
            var order = new Entity("cnt_order");
            order["cnt_name"] = orderName;
            order["cnt_customer"] = customerRef;
            order["cnt_status"] = new OptionSetValue(100000000); // Draft
            order["cnt_orderedon"] = DateTime.UtcNow;
            var orderId = service.Create(order);

            trace.Trace("Created order {0}", orderId);

            // Parse and create line items
            // Using simple string splitting — no external JSON libraries in sandbox
            // For complex payloads, use Entity/EntityCollection parameter types instead
            var lines = ParseLineItems(lineItemsJson);
            int lineNumber = 1;
            foreach (var line in lines)
            {
                var lineEntity = new Entity("cnt_orderline");
                lineEntity["cnt_order"] = new EntityReference("cnt_order", orderId);
                lineEntity["cnt_linenumber"] = lineNumber++;
                lineEntity["cnt_productname"] = line.ProductName;
                lineEntity["cnt_quantity"] = line.Quantity;
                lineEntity["cnt_unitprice"] = new Money(line.UnitPrice);
                service.Create(lineEntity);
            }

            trace.Trace("Created {0} line items", lineNumber - 1);

            // If ANY create above fails, ALL are rolled back automatically

            context.OutputParameters["OrderId"] = orderId.ToString();
            context.OutputParameters["Success"] = true;
        }
        catch (InvalidPluginExecutionException) { throw; }
        catch (Exception ex)
        {
            trace.Trace("Error: {0}", ex.ToString());
            throw new InvalidPluginExecutionException(
                "Failed to create order. All changes have been rolled back.", ex);
        }
    }

    private List<LineItemData> ParseLineItems(string json)
    {
        // Simple parsing without external JSON libraries
        // In production, consider using Entity/EntityCollection parameters instead
        var result = new List<LineItemData>();
        // ... parse logic ...
        return result;
    }

    private class LineItemData
    {
        public string ProductName { get; set; }
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
    }
}
```

### Pattern 2: Inventory Transfer (Debit + Credit)

```csharp
public class TransferInventoryPlugin : IPlugin
{
    public void Execute(IServiceProvider serviceProvider)
    {
        var context = (IPluginExecutionContext)
            serviceProvider.GetService(typeof(IPluginExecutionContext));
        var trace = (ITracingService)
            serviceProvider.GetService(typeof(ITracingService));
        var serviceFactory = (IOrganizationServiceFactory)
            serviceProvider.GetService(typeof(IOrganizationServiceFactory));
        var service = serviceFactory.CreateOrganizationService(null);

        try
        {
            var productId = (Guid)context.InputParameters["ProductId"];
            var fromWarehouseId = (Guid)context.InputParameters["FromWarehouseId"];
            var toWarehouseId = (Guid)context.InputParameters["ToWarehouseId"];
            var quantity = (int)context.InputParameters["Quantity"];

            // Read current stock (both warehouses)
            var fromStock = service.Retrieve("cnt_warehousestock", fromWarehouseId,
                new ColumnSet("cnt_quantity"));
            var toStock = service.Retrieve("cnt_warehousestock", toWarehouseId,
                new ColumnSet("cnt_quantity"));

            var fromQty = fromStock.GetAttributeValue<int>("cnt_quantity");
            var toQty = toStock.GetAttributeValue<int>("cnt_quantity");

            if (fromQty < quantity)
            {
                throw new InvalidPluginExecutionException(
                    $"Insufficient stock: {fromQty} available, {quantity} requested.");
            }

            // Debit source
            var debit = new Entity("cnt_warehousestock", fromWarehouseId);
            debit["cnt_quantity"] = fromQty - quantity;
            service.Update(debit);

            // Credit destination
            var credit = new Entity("cnt_warehousestock", toWarehouseId);
            credit["cnt_quantity"] = toQty + quantity;
            service.Update(credit);

            // Create transfer record
            var transfer = new Entity("cnt_inventorytransfer");
            transfer["cnt_product"] = new EntityReference("cnt_product", productId);
            transfer["cnt_fromwarehouse"] = new EntityReference("cnt_warehousestock", fromWarehouseId);
            transfer["cnt_towarehouse"] = new EntityReference("cnt_warehousestock", toWarehouseId);
            transfer["cnt_quantity"] = quantity;
            transfer["cnt_transferdate"] = DateTime.UtcNow;
            service.Create(transfer);

            trace.Trace("Transferred {0} units of product {1}", quantity, productId);

            context.OutputParameters["Success"] = true;
            context.OutputParameters["NewFromQuantity"] = fromQty - quantity;
            context.OutputParameters["NewToQuantity"] = toQty + quantity;
        }
        catch (InvalidPluginExecutionException) { throw; }
        catch (Exception ex)
        {
            trace.Trace("Transfer error: {0}", ex.ToString());
            throw new InvalidPluginExecutionException(
                "Inventory transfer failed. No changes were made.", ex);
        }
    }
}
```

### Pattern 3: Status Transition with Validation

```csharp
public class ApproveApplicationPlugin : IPlugin
{
    public void Execute(IServiceProvider serviceProvider)
    {
        var context = (IPluginExecutionContext)
            serviceProvider.GetService(typeof(IPluginExecutionContext));
        var trace = (ITracingService)
            serviceProvider.GetService(typeof(ITracingService));
        var serviceFactory = (IOrganizationServiceFactory)
            serviceProvider.GetService(typeof(IOrganizationServiceFactory));

        // Use SYSTEM for the approval but record who approved
        var service = serviceFactory.CreateOrganizationService(null);

        try
        {
            var applicationId = (Guid)context.InputParameters["ApplicationId"];
            var approverNotes = (string)context.InputParameters["ApproverNotes"];
            var approverId = context.InitiatingUserId; // The real user

            // Retrieve current application state
            var app = service.Retrieve("cnt_application", applicationId,
                new ColumnSet("cnt_status", "cnt_applicantname", "cnt_requiredapprovals"));

            var currentStatus = app.GetAttributeValue<OptionSetValue>("cnt_status")?.Value;
            if (currentStatus != 100000001) // Submitted
            {
                throw new InvalidPluginExecutionException(
                    "Only submitted applications can be approved.");
            }

            // Update application status
            var update = new Entity("cnt_application", applicationId);
            update["cnt_status"] = new OptionSetValue(100000002); // Approved
            update["cnt_approvedon"] = DateTime.UtcNow;
            update["cnt_approvedby"] = new EntityReference("systemuser", approverId);
            update["cnt_approvernotes"] = approverNotes;
            service.Update(update);

            // Create audit/history record
            var history = new Entity("cnt_applicationhistory");
            history["cnt_application"] = new EntityReference("cnt_application", applicationId);
            history["cnt_action"] = new OptionSetValue(100000001); // Approved
            history["cnt_performedby"] = new EntityReference("systemuser", approverId);
            history["cnt_notes"] = approverNotes;
            history["cnt_performedon"] = DateTime.UtcNow;
            service.Create(history);

            context.OutputParameters["Success"] = true;
        }
        catch (InvalidPluginExecutionException) { throw; }
        catch (Exception ex)
        {
            trace.Trace("Approval error: {0}", ex.ToString());
            throw new InvalidPluginExecutionException(
                "Approval failed. No changes were made.", ex);
        }
    }
}
```

### Pattern 4: Concurrency Lock (Update-as-Lock)

Dataverse does not expose SQL-style `UPDLOCK` hints. To prevent race conditions (e.g., two
users reserving the same resource simultaneously), use the **update-as-lock** pattern:
add a dedicated text column (e.g., `cnt_lock`) to the table being protected, then
`Update()` that column inside the plugin transaction. The platform's row-level write lock
on the `Update()` call serializes concurrent plugin executions for the same record.

Reference implementation: [contoso-real-estate-power-platform ReserveListing plugin](https://github.com/microsoft/contoso-real-estate-power-platform/tree/main/src/core/plugins/business-logic)

```csharp
public class ReserveResourcePlugin : IPlugin
{
    public void Execute(IServiceProvider serviceProvider)
    {
        var context = (IPluginExecutionContext)
            serviceProvider.GetService(typeof(IPluginExecutionContext));
        var trace = (ITracingService)
            serviceProvider.GetService(typeof(ITracingService));
        var serviceFactory = (IOrganizationServiceFactory)
            serviceProvider.GetService(typeof(IOrganizationServiceFactory));
        var service = serviceFactory.CreateOrganizationService(null); // SYSTEM

        try
        {
            var resourceId = (Guid)context.InputParameters["ResourceId"];

            // 1. Generate a unique session ID
            var sessionId = Guid.NewGuid().ToString();

            // 2. Retrieve the resource and write the session ID to the Lock column.
            //    The Update() call acquires a row-level write lock in the DB transaction.
            //    If another plugin is already updating this row, this call BLOCKS until
            //    that transaction commits or rolls back — serializing concurrent access.
            var resource = service.Retrieve("cnt_resource", resourceId,
                new ColumnSet("cnt_resourceid", "cnt_lock"));
            resource["cnt_lock"] = sessionId;
            service.Update(resource);

            trace.Trace("Resource {0} locked with session {1}", resourceId, sessionId);

            // 3. Now safely perform the protected business logic.
            //    No other plugin can modify this resource until our transaction completes.
            var isAvailable = CheckAvailability(service, resourceId);
            if (!isAvailable)
            {
                throw new InvalidPluginExecutionException(
                    "Resource is not available. All changes rolled back.");
            }

            // 4. Create the reservation / perform the protected operation
            var reservation = new Entity("cnt_reservation");
            reservation["cnt_resource"] = new EntityReference("cnt_resource", resourceId);
            reservation["cnt_sessionid"] = sessionId;
            reservation["cnt_reservedon"] = DateTime.UtcNow;
            var reservationId = service.Create(reservation);

            context.OutputParameters["ReservationId"] = reservationId.ToString();
            context.OutputParameters["Success"] = true;

            // 5. When the plugin transaction commits, the row lock is released automatically.
        }
        catch (InvalidPluginExecutionException) { throw; }
        catch (Exception ex)
        {
            trace.Trace("Reserve error: {0}", ex.ToString());
            throw new InvalidPluginExecutionException(
                "Reservation failed. All changes rolled back.", ex);
        }
    }

    private bool CheckAvailability(IOrganizationService service, Guid resourceId)
    {
        // Query for conflicting reservations, etc.
        return true;
    }
}
```

**How it works:**

| Step | What happens |
|---|---|
| `service.Update(resource)` | Dataverse acquires a row-level write lock on the resource record within the plugin's DB transaction |
| Concurrent plugin hits same record | The second `Update()` call blocks (waits) until the first transaction commits or rolls back |
| Business logic executes | Only one plugin at a time can proceed past the lock for a given record |
| Transaction commits/rolls back | Row lock is released automatically — no manual unlock needed |

**Key points:**

- The lock column value itself doesn't matter — its purpose is to trigger the `Update()` which acquires the DB row lock
- The lock is held for the duration of the plugin's DB transaction, not indefinitely
- If the plugin throws, the transaction rolls back and the lock column reverts
- This pattern is scoped to a single record — use the parent/shared record as the lock target
- **Do NOT use `Thread.Sleep()` or polling** — the platform handles the blocking automatically

## Testing and Debugging

### Testing with Postman

1. Set up a Postman environment with your Dataverse org URL and OAuth token
2. For Actions: `POST {{orgUrl}}/api/data/v9.2/cnt_ProcessOrder`
   with JSON body containing input parameters
3. For Functions: `GET {{orgUrl}}/api/data/v9.2/cnt_GetPlayerStats(PlayerId='...')`
4. Check the response for output properties

### Testing with PowerShell

```powershell
$token = az account get-access-token --resource "https://org.crm6.dynamics.com/" `
    --tenant "your-tenant-id" --query accessToken -o tsv

$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type"  = "application/json; charset=utf-8"
    "OData-Version" = "4.0"
}

$body = @{
    "OrderId" = "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
    "LineItemsJson" = "[{""ProductName"":""Widget"",""Quantity"":5,""UnitPrice"":29.99}]"
} | ConvertTo-Json

$result = Invoke-RestMethod -Uri "https://org.crm6.dynamics.com/api/data/v9.2/cnt_ProcessOrder" `
    -Method POST -Headers $headers -Body $body

Write-Host "Success: $($result.Success)"
```

### Verify Registration

Query the Custom API definition to confirm it was created correctly:

```http
GET /customapis?$filter=uniquename eq 'cnt_ProcessOrder'&$expand=CustomAPIRequestParameters,CustomAPIResponseProperties
```

### Direct Web API Test

```http
POST [org-url]/api/data/v9.2/cnt_ProcessOrder
Content-Type: application/json

{
  "OrderId": "00000000-0000-0000-0000-000000000001",
  "LineItemsJson": "[{\"ProductName\":\"Widget\",\"Quantity\":5,\"UnitPrice\":29.99}]"
}
```

**Expected response:**

```json
{
  "@odata.context": "[org-url]/api/data/v9.2/$metadata#Microsoft.Dynamics.CRM.cnt_ProcessOrderResponse",
  "Success": true,
  "ConfirmationNumber": "ORD-00000000000000000000000000000001"
}
```

### Enable Plugin Trace Logging

In Power Platform admin center or via API:

- **Off** — No tracing (production default)
- **Exception** — Log only when errors occur
- **All** — Log all `trace.Trace()` calls (development)

### View Trace Logs

```http
GET [org-url]/api/data/v9.2/plugintracelogs
  ?$filter=typename eq 'Contoso.Plugins.ProcessOrderPlugin'
  &$orderby=createdon desc
  &$top=10
  &$select=messageblock,exceptiondetails,createdon,performanceexecutionstarttime,performanceexecutionduration
```

## Common Gotchas

1. **Missing plugin**: Custom API with no plugin executes with HTTP 200 but does nothing.
   Always register the plugin BEFORE or at the same time as the API definition.

2. **Wrong binding type call syntax**: Bound APIs must be called with the entity path prefix;
   global APIs must NOT include an entity path. Mixing them up returns 404.

3. **Function with side effects**: If your function modifies data, Dataverse may not
   roll back changes on error. Use Actions for data modifications.

4. **Parameter name case sensitivity**: Parameter names in the request body must match
   the `uniquename` exactly (case-sensitive).

5. **Plugin type ID**: The `plugintypeid` must reference the specific plugin TYPE
   (step class), not the plugin assembly. Query `/plugintypes` to find the correct GUID.

6. **Solution awareness**: Always include `MSCRM.SolutionUniqueName` header when creating
   Custom APIs, parameters, and response properties. Otherwise they land in the Default Solution.

7. **Decimal parameters in Function URLs**: Decimal values passed in function GET URLs
   without the `m` suffix cause: `Expression of type 'Edm.Single' cannot be converted to type 'Edm.Decimal'`.
   Always suffix decimal values: `Amount=123.45m`.

8. **Bound parameter not in body**: For bound actions/functions, the entity reference is
   derived from the URL path (`entityset(guid)/Microsoft.Dynamics.CRM.ApiName`). Do NOT
   also include the bound entity in the request body — it's only specified in the path.

9. **Entity parameter `@odata.type` annotation**: When passing Entity or EntityReference
   parameters in action POST bodies, the object must include
   `"@odata.type": "Microsoft.Dynamics.CRM.{tablename}"` and the primary ID attribute.
   Without `@odata.type`, Dataverse cannot determine which table the entity belongs to.

10. **OData batch for Custom APIs**: Custom API calls can be included in OData `$batch`
    requests. Wrap multiple Custom API calls in a change set to execute them atomically
    on the client side (independent of server-side plugin transactions). Useful for calling
    multiple Custom APIs where all-or-nothing semantics are needed at the HTTP layer.

11. **Custom API parameter uniquenames must be SHORT.** Use just the parameter name
    (e.g., `Action`), not a qualified name like `cnt_JobSiteAction.Action`. Long uniquenames
    cause silent failures or confusing errors.

12. **Plugin state machine dict keys: camelCase, no spaces.** When using dictionaries for
    state machine transitions in plugin code, keys must be camelCase without spaces
    (e.g., `UnderReview`, not `Under Review`). Spaces in keys cause lookup misses.

13. **Plugin assembly must be signed — `pac plugin init` does this by default.** The assembly
    must have a strong name (public key token) for Dataverse sandbox isolation. The scaffold
    generates a `.snk` and wires it into the `.csproj` for you, so don't pass `--skip-signing`,
    delete the key, or hand-create one with `sn -k`. Without signing, registration fails.

14. **SDK logical names are SINGULAR.** When referencing tables in plugin code, use the
    singular logical name (`cnt_jobposting`, not `cnt_jobpostings`). The plural form is
    the entity set name used only in OData URLs.

15. **No SQL-style `UPDLOCK` in Dataverse plugins.** You cannot use lock hints like
    `UPDLOCK` or `HOLDLOCK` to control concurrency. Instead, use the **update-as-lock**
    pattern: add a dedicated text column (e.g., `cnt_lock`) and `Update()` it inside
    the plugin transaction to acquire a row-level write lock. See Pattern 4 above.

## JSON Handling in Sandbox Plugins

Sandbox plugins have limited library access. For complex parameter passing:

1. **Prefer typed parameters** — Use `Entity`, `EntityCollection`, `EntityReference` types
   over JSON strings when possible
2. **Simple JSON** — For string parameters containing JSON, use basic string manipulation
   or `System.Runtime.Serialization.Json.DataContractJsonSerializer`
3. **Avoid external packages** — Don't reference Newtonsoft.Json or System.Text.Json
   unless they're included in the sandbox allow-list (check your Dataverse version)

### Using DataContractJsonSerializer

```csharp
using System.IO;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;

[DataContract]
public class LineItem
{
    [DataMember] public string ProductName { get; set; }
    [DataMember] public int Quantity { get; set; }
    [DataMember] public decimal UnitPrice { get; set; }
}

private List<LineItem> DeserializeLineItems(string json)
{
    var serializer = new DataContractJsonSerializer(typeof(List<LineItem>));
    using (var stream = new MemoryStream(System.Text.Encoding.UTF8.GetBytes(json)))
    {
        return (List<LineItem>)serializer.ReadObject(stream);
    }
}
```

## Performance and Limits

| Constraint | Limit |
|---|---|
| Synchronous timeout | 2 minutes |
| Assembly size | 16 MB |
| Maximum depth | 8 (recursive plugin calls) |
| Isolation | Sandbox (online), unlimited (on-premises) |
| Network | Limited to allow-listed endpoints |
| No multi-threading | `Task.Run()`, `Parallel.ForEach()` prohibited |
| No `Thread.Sleep()` | No delays in plugin code |

### Keep It Small

Custom API plugins should be **small, focused units of work**:

- One business operation per Custom API
- Prefer multiple focused APIs over one large API with conditional logic
- If an operation might exceed 2 minutes, break it into smaller steps
  or offload to async processing (Power Automate, async plugin)
- Aim for operations that complete in seconds, not minutes
