# Server Logic (Preview)

## Contents

- [When to Use Server Logic](#when-to-use-server-logic)
- [Architecture](#architecture)
- [Server Objects Reference](#server-objects-reference)
- [Creating Server Logic](#creating-server-logic)
- [Calling Server Logic from a React SPA](#calling-server-logic-from-a-react-spa)
- [Multi-Step Operations and Transactions](#multi-step-operations-and-transactions)
- [Calling External APIs with Secrets](#calling-external-apis-with-secrets)
- [Debugging Locally](#debugging-locally)
- [Deployment and Testing](#deployment-and-testing)
- [Site Settings](#site-settings)
- [Key Constraints](#key-constraints)
Server logic lets you run JavaScript securely **on the Power Pages server** — hidden from the browser, protected by web roles, and stored in Dataverse. It's the Power Pages equivalent of a backend API layer: define functions for HTTP verbs (GET/POST/PUT/PATCH/DELETE) and call them from the client via `/_api/serverlogics/<name>`.

## When to Use Server Logic

Use server logic when the client-side `/_api/` Web API is insufficient:

| Scenario | Why Server Logic |
|---|---|
| **Multi-step operations (non-atomic)** | Perform multiple Dataverse operations in sequence with manual rollback on failure. **Not transactional** — for true atomic transactions, use a C# Custom API plug-in (see below) |
| **Bypass Dataverse cache** | Use the `skipCache` parameter on `RetrieveRecord` / `RetrieveMultipleRecords` to read fresh data |
| **Call external APIs** | Integrate with REST APIs, Azure Functions, or third-party services without exposing secrets in client code |
| **Custom validation / business rules** | Validate data server-side before writing to Dataverse |
| **Capacity / inventory / quota enforcement** | Any operation where the client would read a value (e.g., available places), check a condition (places > 0), and write back (decrement) is a **race condition**. Two simultaneous users can both read "3 places available" and both book. The server must atomically validate-and-mutate: check capacity AND create the booking AND decrement in one call. For true atomicity, use `InvokeCustomApi` to call a C# Custom API plugin |
| **Aggregate / transform data** | Combine data from multiple tables or external sources, return a single payload to the client |
| **Invoke Dataverse Custom APIs** | Call bound/unbound Custom APIs (actions and functions) registered in Dataverse |
| **Protect secrets** | API keys, connection strings, and credentials stored in environment variables — never exposed to the browser |

### Elevated Privileges

Server logic runs under the **Power Pages S2S application identity** (the Entra ID app created when the site was provisioned). This means Dataverse operations execute with the application's permissions, **not** the signed-in user's permissions. The S2S identity typically has broader Dataverse access than any portal user.

However, **web roles still gate who can call the server logic endpoint**. You assign web roles when creating the server logic record. Only users with those roles can invoke the API. Table permissions on the server logic determine which tables the server logic can access.

### Bypass the Dataverse Cache

Power Pages caches Dataverse data per user with a 15-minute refresh SLA. Server logic can bypass this:

```javascript
// Pass true as the 4th parameter (skipCache) to get fresh data
Server.Connector.Dataverse.RetrieveRecord("accounts", id, "$select=name,revenue", true);
Server.Connector.Dataverse.RetrieveMultipleRecords("accounts", "$select=name&$top=10", true);
```

Use `skipCache` when you need guaranteed-fresh reads (e.g., after a write, or for real-time dashboards).

## Architecture

```
Browser (React SPA)
   │
   │  fetch("/_api/serverlogics/my-logic?param=value", { method: "POST", body: ... })
   │  (with __RequestVerificationToken header)
   │
   ▼
Power Pages Runtime (server)
   │
   │  Validates session + web roles + CSRF token
   │  Executes your JavaScript (ECMAScript 2023)
   │
   ├──► Server.Connector.Dataverse.*   (S2S connection to Dataverse)
   ├──► Server.Connector.HttpClient.*  (outbound HTTP to external APIs)
   ├──► Server.SiteSetting.Get(...)    (read site settings)
   ├──► Server.EnvironmentVariable.get(...) (read env variables)
   ├──► Server.User.*                  (signed-in user details)
   ├──► Server.Website.*               (website record details)
   ├──► Server.Context.*               (request metadata)
   └──► Server.Logger.*                (diagnostic logging)
   │
   ▼
Response JSON returned to browser
```

## Server Objects Reference

### Server.Connector.Dataverse

CRUD operations and Custom API invocation. All methods use the **EntitySetName** (plural), not the logical name.

| Method | Signature | Notes |
|---|---|---|
| `CreateRecord` | `(entitySetName, payload)` | `payload` is a JSON string |
| `RetrieveRecord` | `(entitySetName, id, options?, skipCache?)` | `options` = OData query string (e.g., `"$select=name"`) |
| `RetrieveMultipleRecords` | `(entitySetName, options?, skipCache?)` | `options` = OData query string |
| `UpdateRecord` | `(entitySetName, id, payload)` | `payload` is a JSON string. **Does NOT accept a 4th parameter** — passing an extra arg causes an unhandled server exception |
| `DeleteRecord` | `(entitySetName, id)` | |
| `InvokeCustomApi` | `(httpMethod, url, payload?)` | Invoke bound/unbound Custom APIs |

> **CRITICAL: All Dataverse connector methods return JSON strings, NOT objects.**
> You must `JSON.parse()` the return value to get the response object. Then `Body` is also a JSON string requiring a second `JSON.parse()` to get the actual data.
>
> ```javascript
> // WRONG — will fail at runtime
> const resp = Server.Connector.Dataverse.RetrieveRecord("accounts", id, "$select=name");
> const name = resp.Body.name; // TypeError: resp.Body is undefined
>
> // CORRECT — double-parse
> const resp = JSON.parse(Server.Connector.Dataverse.RetrieveRecord("accounts", id, "$select=name"));
> const data = JSON.parse(resp.Body);
> const name = data.name;
> ```

**Dataverse response shape** (after the first `JSON.parse`):

```javascript
{
    "StatusCode": 204,
    "Body": "",           // Also a JSON string — must JSON.parse() again for data
    "IsSuccessStatusCode": true,
    "ReasonPhrase": "No Content",
    "ServerError": false,
    "ServerErrorMessage": null,
    "Headers": { ... }
}
```

**Custom API examples:**

```javascript
// Unbound function
Server.Connector.Dataverse.InvokeCustomApi("get", "new_MyUnboundFunction(Param1='value1')");

// Bound action
Server.Connector.Dataverse.InvokeCustomApi(
  "post",
  "accounts(00000000-0000-0000-0000-000000000001)/Microsoft.Dynamics.CRM.new_CustomBoundAction",
  '{ "parameter1": "value1" }'
);
```

### Server.Connector.HttpClient

Outbound HTTP calls to external services. Supports `application/json`, `text/html`, and `application/x-www-form-urlencoded` content types.

| Method | Signature |
|---|---|
| `GetAsync` | `(url, headers)` |
| `PostAsync` | `(url, body, headers, contentType)` |
| `PutAsync` | `(url, body, headers, contentType)` |
| `PatchAsync` | `(url, body, headers, contentType)` |
| `DeleteAsync` | `(url, headers)` |

All methods are **async** — use `await`.

**HttpClient response shape:**

```javascript
{
    "StatusCode": 200,
    "Body": "JsonString",
    "IsSuccessStatusCode": true,
    "ReasonPhrase": "OK",
    "ServerError": false,
    "ServerErrorMessage": null,
    "Headers": { "Content-Type": "application/json", ... }
}
```

### Server.Context

Request metadata for the current invocation.

| Property | Description |
|---|---|
| `ActivityId` | Unique request ID |
| `Body` | Raw request body (string) |
| `FunctionName` | Invoked function name |
| `Headers` | Request headers |
| `HttpMethod` | HTTP method |
| `QueryParameters` | Query string parameters (object) |
| `ServerLogicName` | Name of the server logic |
| `Url` | Full request URL |

### Server.User

Details of the signed-in user. Returns `null` for anonymous users.

```javascript
Server.User.fullname;  // e.g., "Jane Smith"
```

### Server.SiteSetting

Read site setting values.

```javascript
Server.SiteSetting.Get("Search/Enabled");
```

### Server.EnvironmentVariable

Read Dataverse environment variable values. Use for secrets and configuration.

```javascript
Server.EnvironmentVariable.get("MY_API_KEY");
```

### Server.Website

Current website record details.

```javascript
Server.Website.adx_primarydomain;
```

### Server.Logger

Diagnostic logging visible in the Power Pages DevTools browser extension.

```javascript
Server.Logger.Log("Information message");
Server.Logger.Warn("Warning message");
Server.Logger.Error("Error message");
```

## Creating Server Logic

### Step 1: Create in Design Studio

1. Sign into [Power Pages](https://make.powerpages.microsoft.com/)
2. Select site → **Edit**
3. Navigate to **Set up** workspace → **Server logic (preview)**
4. Select **+ New server logic**
5. Enter a **name** — this becomes the API resource identifier in the URL: `/_api/serverlogics/<name>`
6. Select **+ Add roles** to assign web roles that can call this endpoint
7. Select **…** → **Edit code** → **Open Visual Studio Code**

### Step 2: Author the JavaScript

The file contains stub functions for each HTTP method. Implement the ones you need:

```javascript
// ─── Server Logic: my-logic-name ───────────────────────────────────

function get() {
  try {
    const id = Server.Context.QueryParameters["id"];
    
    if (id) {
      // Single record — bypass cache for fresh data
      return Server.Connector.Dataverse.RetrieveRecord(
        "accounts", id, "$select=name,telephone1,revenue", true
      );
    }
    
    // List records
    return Server.Connector.Dataverse.RetrieveMultipleRecords(
      "accounts", "$select=name,telephone1&$top=50"
    );
  } catch (err) {
    Server.Logger.Error("GET failed: " + err.message);
    return JSON.stringify({ error: err.message });
  }
}

function post() {
  try {
    const data = Server.Context.Body;
    Server.Logger.Log("Creating record: " + data);
    return Server.Connector.Dataverse.CreateRecord("accounts", data);
  } catch (err) {
    Server.Logger.Error("POST failed: " + err.message);
    return JSON.stringify({ error: err.message });
  }
}

function put() {
  try {
    const id = Server.Context.QueryParameters["id"];
    const data = Server.Context.Body;
    return Server.Connector.Dataverse.UpdateRecord("accounts", id, data);
  } catch (err) {
    Server.Logger.Error("PUT failed: " + err.message);
    return JSON.stringify({ error: err.message });
  }
}

function patch() {
  try {
    const id = Server.Context.QueryParameters["id"];
    const data = Server.Context.Body;
    return Server.Connector.Dataverse.UpdateRecord("accounts", id, data);
  } catch (err) {
    Server.Logger.Error("PATCH failed: " + err.message);
    return JSON.stringify({ error: err.message });
  }
}

function del() {
  // NOTE: "delete" is a reserved keyword — the function must be named "del"
  try {
    const id = Server.Context.QueryParameters["id"];
    return Server.Connector.Dataverse.DeleteRecord("accounts", id);
  } catch (err) {
    Server.Logger.Error("DELETE failed: " + err.message);
    return JSON.stringify({ error: err.message });
  }
}
```

> **Note:** These stub functions return the raw Dataverse connector result (a JSON string) directly. The return value becomes the `data` field in the server logic response envelope. The client must parse it. For more robust patterns that parse the response server-side and return structured data, see the multi-step operation examples below.

### Step 3: Save

Save the file in VS Code. The code is stored in Dataverse and automatically available at the server logic endpoint.

## Calling Server Logic from a React SPA

Server logic endpoints live at `/_api/serverlogics/<name>`. They require the same **anti-forgery token** as regular `/_api/` calls.

### Add a Server Logic Client

Create a thin wrapper that reuses the existing `buildPowerPagesHeaders` from `powerPagesApi.ts`:

```typescript
// src/shared/serverLogicClient.ts
import { buildPowerPagesHeaders, parseResponseBody } from './powerPagesApi';

// IMPORTANT: The server logic response envelope uses lowercase property names
export interface ServerLogicResponse<T = unknown> {
  requestId: string;
  success: boolean;
  data: T;
  executionTime: number;
  serverLogicName: string;
  error: string | null;
}

const SERVER_LOGIC_BASE = '/_api/serverlogics';

export async function callServerLogic<T = unknown>(
  logicName: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  options?: {
    queryParams?: Record<string, string>;
    body?: unknown;
  }
): Promise<ServerLogicResponse<T>> {
  const url = new URL(`${SERVER_LOGIC_BASE}/${logicName}`, window.location.origin);
  
  if (options?.queryParams) {
    for (const [key, value] of Object.entries(options.queryParams)) {
      url.searchParams.set(key, value);
    }
  }

  const headers = await buildPowerPagesHeaders(undefined, {
    accept: 'application/json',
    contentType: method === 'GET' || method === 'DELETE' ? null : 'application/json',
    prefer: null,
  });

  const response = await fetch(url.pathname + url.search, {
    method,
    headers,
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    throw new Error(`Server logic "${logicName}" failed: ${response.status} ${response.statusText}`);
  }

  const result = await parseResponseBody<ServerLogicResponse<T>>(response);
  if (!result) {
    throw new Error(`Server logic "${logicName}" returned empty response`);
  }

  return result;
}
```

### Usage in a Service

```typescript
// src/features/exchange-rate/exchangeRateService.ts
import { callServerLogic } from '../../shared/serverLogicClient';

interface ExchangeRate {
  from: string;
  to: string;
  rate: number;
}

export async function getExchangeRate(from: string, to: string): Promise<ExchangeRate> {
  const result = await callServerLogic<ExchangeRate>('exchange-rate', 'GET', {
    queryParams: { from, to },
  });

  if (!result.success) {
    throw new Error(result.error || 'Failed to fetch exchange rate');
  }

  // The server logic response wraps the data — parse it if it's a string
  const data = typeof result.data === 'string' ? JSON.parse(result.data) : result.data;
  return data;
}
```

### Local Development (localhost)

When developing locally with Vite, server logic calls go through the same proxy as regular `/_api/` calls. The Vite proxy configuration in `vite.config.ts` already handles `/_api/*` routes:

```typescript
// vite.config.ts — the /_api proxy covers server logic too
server: {
  proxy: {
    '/_api': {
      target: 'https://your-site.powerappsportals.com',
      changeOrigin: true,
      secure: true,
    }
  }
}
```

Bearer auth works for server logic endpoints the same way as regular Web API calls. No additional proxy configuration is needed.

## Multi-Step Operations and Transactions

> **IMPORTANT: Server logic has NO transaction support.** Each `Server.Connector.Dataverse` call is an independent HTTP request to Dataverse. If the third call fails, the first two have already committed — there is no automatic rollback. For **true atomic transactions** where all operations must succeed or fail together, you **must** implement a **C# Dataverse Custom API plug-in** and call it from server logic via `InvokeCustomApi`. This is the only way to get transactional guarantees in Power Pages.

For non-critical multi-step operations where eventual consistency is acceptable, you can use compensating actions (manual rollback):

### Pattern: Create Parent + Children with Rollback

```javascript
function post() {
  let createdParentId = null;
  const createdChildIds = [];

  try {
    // Step 1: Create parent
    const parentData = JSON.parse(Server.Context.Body);
    const children = parentData.children || [];
    delete parentData.children;

    const parentResult = JSON.parse(Server.Connector.Dataverse.CreateRecord(
      "js_orders",
      JSON.stringify(parentData)
    ));

    // CreateRecord returns 204 No Content — Body is empty.
    // Extract the new record GUID from the OData-EntityId header.
    const parentEntityIdHeader = parentResult.Headers["OData-EntityId"];
    const parentMatch = parentEntityIdHeader.match(/\(([0-9a-f\-]+)\)/);
    createdParentId = parentMatch ? parentMatch[1] : null;
    if (!createdParentId) {
      throw new Error("Failed to extract parent record ID from OData-EntityId header");
    }

    // Step 2: Create children
    for (const child of children) {
      child["js_Order@odata.bind"] = `/js_orders(${createdParentId})`;
      const childResult = JSON.parse(Server.Connector.Dataverse.CreateRecord(
        "js_orderlines",
        JSON.stringify(child)
      ));
      const childEntityIdHeader = childResult.Headers["OData-EntityId"];
      const childMatch = childEntityIdHeader.match(/\(([0-9a-f\-]+)\)/);
      if (childMatch) createdChildIds.push(childMatch[1]);
    }

    return JSON.stringify({
      success: true,
      orderId: createdParentId,
      lineCount: createdChildIds.length,
    });
  } catch (err) {
    Server.Logger.Error("Transaction failed, rolling back: " + err.message);

    // Compensating actions — delete what was created
    for (const childId of createdChildIds) {
      try {
        Server.Connector.Dataverse.DeleteRecord("js_orderlines", childId);
      } catch (rollbackErr) {
        Server.Logger.Error("Rollback child failed: " + rollbackErr.message);
      }
    }

    if (createdParentId) {
      try {
        Server.Connector.Dataverse.DeleteRecord("js_orders", createdParentId);
      } catch (rollbackErr) {
        Server.Logger.Error("Rollback parent failed: " + rollbackErr.message);
      }
    }

    return JSON.stringify({ success: false, error: err.message });
  }
}
```

### Pattern: Read-Validate-Write with Fresh Data

```javascript
function post() {
  try {
    const body = JSON.parse(Server.Context.Body);
    const orderId = body.orderId;
    const quantity = body.quantity;

    // Read with skipCache to get fresh inventory
    // Step 1: JSON.parse the return value (it's a JSON string)
    const inventoryResp = JSON.parse(Server.Connector.Dataverse.RetrieveRecord(
      "js_inventoryitems",
      body.inventoryItemId,
      "$select=js_quantity,js_name",
      true  // skipCache — critical for accurate stock check
    ));
    // Step 2: JSON.parse the Body (also a JSON string) to get the actual data
    const inventoryData = JSON.parse(inventoryResp.Body);
    const currentStock = inventoryData.js_quantity;

    if (currentStock < quantity) {
      return JSON.stringify({
        success: false,
        error: `Insufficient stock: ${currentStock} available, ${quantity} requested`,
      });
    }

    // Update inventory
    Server.Connector.Dataverse.UpdateRecord(
      "js_inventoryitems",
      body.inventoryItemId,
      JSON.stringify({ js_quantity: currentStock - quantity })
    );

    // Create order line
    Server.Connector.Dataverse.CreateRecord(
      "js_orderlines",
      JSON.stringify({
        "js_Order@odata.bind": `/js_orders(${orderId})`,
        "js_InventoryItem@odata.bind": `/js_inventoryitems(${body.inventoryItemId})`,
        js_quantity: quantity,
      })
    );

    return JSON.stringify({ success: true });
  } catch (err) {
    Server.Logger.Error("Order processing failed: " + err.message);
    return JSON.stringify({ success: false, error: err.message });
  }
}
```

### Pattern: C# Custom API Plug-in for True Transactions (RECOMMENDED)

> **This is the ONLY way to get atomic transactions in Power Pages.** Server logic JavaScript cannot provide transactional guarantees. When you need all-or-nothing behavior (e.g., create an order and all its line items atomically, debit inventory and create a shipment together), you **must** write a C# Dataverse Custom API plug-in.

**How it works:**

1. **Create a Custom API** in Dataverse (via the Maker Portal or solution) with request/response parameters for your operation
2. **Write a C# plug-in** that implements the Custom API. Inside the plug-in, all Dataverse operations execute within the **Dataverse transaction pipeline** — if any operation throws, the entire transaction rolls back automatically
3. **Register the plug-in** against the Custom API message
4. **Call it from server logic** using `InvokeCustomApi`

The C# plug-in uses `IOrganizationService` which participates in the platform transaction. Every `Create`, `Update`, `Delete` call inside the plug-in is part of the same database transaction.

**Server logic wrapper:**

```javascript
function post() {
  try {
    const payload = Server.Context.Body;

    // Delegate to C# plug-in — all Dataverse ops inside are transactional
    const result = Server.Connector.Dataverse.InvokeCustomApi(
      "post",
      "new_ProcessOrder",
      payload
    );

    return result;
  } catch (err) {
    Server.Logger.Error("Custom API call failed: " + err.message);
    return JSON.stringify({ success: false, error: err.message });
  }
}
```

**When to use this pattern:**

- Creating a parent record and child records that must all succeed or all fail
- Transferring quantities between records (inventory debit + order credit)
- Any operation where partial completion would leave data in an inconsistent state
- Operations requiring elevated Dataverse privileges beyond the S2S identity

**When compensating actions (above) are sufficient:**

- Operations where partial failure can be detected and retried
- Low-risk data creation where orphaned records can be cleaned up
- Read-heavy workflows with a single write at the end

> **Full guide:** For comprehensive guidance on writing the C# Custom API plugins
> (project setup, elevated privileges, transactional patterns, debugging, and
> calling from Code Apps), see `../dataverse-solution-web-api/resources/logic-custom-api-plugins.md`.

## Calling External APIs with Secrets

Store secrets in **environment variables** — never hardcode them:

```javascript
async function get() {
  try {
    const apiKey = Server.EnvironmentVariable.get("WEATHER_API_KEY");
    const city = Server.Context.QueryParameters["city"];

    if (!city) {
      return JSON.stringify({ error: "city parameter is required" });
    }

    const url = `https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${encodeURIComponent(city)}`;
    const response = await Server.Connector.HttpClient.GetAsync(url, {
      "Content-Type": "application/json",
    });

    if (!response.IsSuccessStatusCode) {
      Server.Logger.Error("Weather API failed: " + response.ReasonPhrase);
      return JSON.stringify({ error: "External API call failed" });
    }

    return response.Body;
  } catch (err) {
    Server.Logger.Error("GET failed: " + err.message);
    return JSON.stringify({ error: err.message });
  }
}
```

## Debugging Locally

VS Code desktop provides a lightweight debugging experience with a **mock runtime**.

### Setup

1. Install the **Power Pages VS Code extension**
2. Open the server logic JavaScript file in VS Code Desktop
3. Add a function call at the end of the file to invoke the method you want to debug:

   ```javascript
   get();  // triggers debugging for the get() function
   ```

4. VS Code shows a **Debug** / **Run** button at the top of the file
5. Set breakpoints in your code
6. Click **Debug** — execution pauses at breakpoints

### What Works in Debug Mode

| Object | Behavior |
|---|---|
| `Server.Connector.HttpClient` | **Actual execution** — makes real HTTP calls to external endpoints |
| `Server.Connector.Dataverse` | **Mocked** — returns predefined static values |
| `Server.User` | **Mocked** |
| `Server.SiteSetting` | **Mocked** |
| `Server.Website` | **Mocked** |
| `Server.Context` | **Mocked** |
| `Server.Logger` | **Mocked** |
| `Server.EnvironmentVariable` | **Mocked** |

### Customizing Mock Values

Edit `.vscode/server-logic-debug-runtime.js` to change the mock return values:

```javascript
// .vscode/server-logic-debug-runtime.js
// Modify these values to simulate different scenarios
module.exports = {
  User: { fullname: "Test User", emailaddress1: "test@contoso.com" },
  Context: {
    QueryParameters: { id: "00000000-0000-0000-0000-000000000001", entitySetName: "accounts" },
    Body: '{"name": "Test Account"}',
    HttpMethod: "GET",
  },
  SiteSetting: { "Search/Enabled": "true" },
  // ... other mocked objects
};
```

### Limitations

- Debug mode does **not** connect to the live Power Pages runtime
- Only available in VS Code **Desktop** (not VS Code for the Web)
- Most objects return static mock values
- Always **deploy and test in a dev environment** after local debugging

## Deployment and Testing

### Deploy

Server logic code is stored in Dataverse. When you save the file via the VS Code extension (connected to Power Pages Studio), the code is saved directly to the Dataverse record. No separate deployment step is needed for the code itself.

For **solution-based ALM** (dev → test → prod):

1. Add the server logic records to a **Dataverse solution**
2. Export the solution from dev
3. Import into target environments
4. Or use **Power Platform pipelines** for automated deployment

### Test in a Dev/Test Environment

1. **Sign in** as a user who has the web role assigned to the server logic
2. **Open browser DevTools** → install the **Power Pages DevTools extension** for Edge to see `Server.Logger` output
3. **Call the endpoint** directly or from your SPA:

   ```
   GET https://your-site.powerappsportals.com/_api/serverlogics/my-logic?param=value
   ```

4. **Check the response** for the standard envelope:

   ```json
   {
     "requestId": "...",
     "success": true,
     "data": "...",
     "executionTime": 1234.56,
     "serverLogicName": "my-logic",
     "error": null
   }
   ```

   > **Note:** The response envelope uses **lowercase** property names (`requestId`, `success`, `data`), NOT PascalCase. The `data` field contains the JSON string returned by the server logic function.

5. **Check DevTools** Power Pages tab for logged messages and server-side errors

### Enable Diagnostic Logging

For **public** sites, add a site setting to see server-side errors in the DevTools extension:

| Setting | Value |
|---|---|
| `UserTrace/Debug` | `true` |

(Private sites have diagnostics enabled by default.)

## Site Settings

| Name | Description | Default |
|---|---|---|
| `ServerLogic/Enabled` | Enable / disable server logic feature | `true` |
| `ServerLogic/AllowedDomains` | Restrict which external domains HttpClient can call | All domains |
| `ServerLogic/TimeoutInSeconds` | Max execution time (up to 240 seconds) | `120` |
| `ServerLogic/AllowNetworkingToAllDomains` | Allow networking across all domains | `true` |

## Key Constraints

1. **ECMAScript 2023 only.** No browser APIs (`fetch`, `XMLHttpRequest`, DOM). Use `Server.Connector.HttpClient` for HTTP calls.
2. **Content types:** HttpClient supports only `application/json`, `text/html`, and `application/x-www-form-urlencoded`.
3. **No built-in transactions.** Server logic JavaScript has NO transaction support. Each Dataverse call is independent. For atomic operations, you **must** write a C# Dataverse Custom API plug-in and call it via `InvokeCustomApi`.
4. **`del()` not `delete()`.** The DELETE handler function must be named `del` because `delete` is a JavaScript reserved keyword.
5. **Web roles required.** Every server logic must have at least one web role assigned. Users without the role get 403. When creating server logic records programmatically, the `content` field **must** include the web role association JSON: `{"adx_serverlogic_adx_webrole":["<webrole-guid>"],"display_name":"","description":""}`. If `content` is `"{}"`, the endpoint returns **403 Forbidden** because no web role is granted access.
6. **CSRF token required.** All calls must include the `__RequestVerificationToken` header. The SPA client handles this via `buildPowerPagesHeaders`.
7. **Timeout limit:** Max 240 seconds. Default 120 seconds.
8. **Preview feature.** APIs and behavior may change before GA.
9. **Governance:** When anonymous access governance control is enforced, anonymous users cannot trigger server logic that calls external services.
10. **Dataverse uses EntitySetName.** Always use the plural EntitySetName (e.g., `"accounts"`, `"contacts"`), not the logical name.
11. **Dataverse connector returns JSON strings.** All `Server.Connector.Dataverse` methods return JSON strings, NOT objects. You must `JSON.parse()` every return value. The parsed object's `Body` is also a JSON string requiring a second `JSON.parse()`.
12. **CreateRecord returns 204 with empty Body.** Do NOT try to parse the Body after a successful create — it will throw. The new record's GUID is in `Headers["OData-EntityId"]` as a URL. Extract it with regex: `header.match(/\(([0-9a-f\-]+)\)/)`.
13. **Table permissions are respected.** `Server.Connector.Dataverse.UpdateRecord()` and `CreateRecord()` **DO respect** table permissions (`mspp_write`, `mspp_create`). If `mspp_write=false` on entity permissions, server logic `UpdateRecord` will fail. Keep `mspp_write=true` when server logic needs to update records; rely on server logic validation for security.
14. **UpdateRecord does NOT accept a 4th bypass parameter.** Unlike `RetrieveRecord` which accepts a `skipCache`/bypass boolean as the 4th argument, passing `true` as a 4th argument to `UpdateRecord` causes an **unhandled server exception**. Only `RetrieveRecord` and `RetrieveMultipleRecords` support the 4th parameter.
15. **Lookup binding uses SchemaName (PascalCase).** When setting lookup values, use `@odata.bind` with the **SchemaName** (PascalCase): `"js_ApplicantContact@odata.bind": "/contacts(guid)"`. When filtering by lookup value, use the underscore format with lowercase: `$filter=_js_applicantcontact_value eq {guid}`.
16. **Response envelope uses lowercase.** The `/_api/serverlogics/{name}` response uses **lowercase** property names: `{ requestId, success, data, serverLogicName }` — NOT PascalCase.
17. **Programmatic deployment.** When creating server logic records programmatically (without Power Pages Studio), the component record uses `type: 35`. Upload the JavaScript code via `PATCH powerpagecomponents({id})/filecontent` with a `.sl` file extension. The `content` field **must** contain the web role association JSON (see constraint #5) — never leave it as `"{}"` or the endpoint returns 403.
