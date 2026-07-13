# Delegate Queries — Server-Side Aggregation for Dataverse

## Contents

- [CRITICAL RULES](#critical-rules)
- [Architecture](#architecture)
- [Column Name Mapping](#column-name-mapping)
- [Step 1: OData Client Module (`odataClient.ts`)](#step-1-odata-client-module-odataclientts)
- [Step 2: FetchXML Aggregate Module (`fetchXmlAggregate.ts`)](#step-2-fetchxml-aggregate-module-fetchxmlaggregatets)
- [Step 3: Usage Patterns with Live Code](#step-3-usage-patterns-with-live-code)
- [Gotchas and Critical Details](#gotchas-and-critical-details)
- [When to Remove `fetchXmlAggregate.ts`](#when-to-remove-fetchxmlaggregatets)
- [Anti-Patterns](#anti-patterns)
Perform all aggregate queries (count, sum, groupby) **server-side** instead of fetching
bulk records and aggregating in JavaScript. This applies to Power Apps Code Apps that
need lightweight counts for tab badges, dashboards, and enrichment columns.

## CRITICAL RULES

1. **Never fetch all records to count them.** A `$top=5000` query to count statuses is
   a performance anti-pattern. Use `$apply=groupby` or FetchXML aggregate instead.
2. **Use `$apply=groupby` for choice/option-set columns.** The OData name matches the
   platform name, so `$apply` works directly.
3. **Use FetchXML aggregate for lookup columns.** `$apply=groupby` fails on lookups with
   error `0x80041103` because OData computed names (`_xxx_value`) don't match platform names.
4. **Always normalize GUIDs to lowercase** when using them as Map keys.
5. **Degrade gracefully** — aggregate query failures should log a warning and return
   empty/default values, not crash the page.

---

## Architecture

```
┌──────────────────────────────────────────────────────┐
│ Service (e.g. DataverseJobPostingService)              │
│                                                        │
│  getStatusCounts()  ── odataGet() ──────────────────── $apply=groupby (choice columns)
│  fetchAppCounts()   ── countByLookup() ─────────────── FetchXML aggregate (lookup columns)
│  getById() count    ── countByLookupValue() ────────── FetchXML aggregate (single lookup)
│  downloadResume()   ── sendODataRequest() ──────────── POST actions
└──────────────────────────────────────────────────────┘
         │                    │
         ▼                    ▼
  ┌──────────────┐   ┌────────────────────┐
  │ odataClient  │   │ fetchXmlAggregate  │  ← TEMPORARY (remove when SDK supports $apply
  │              │   │                    │    or Dataverse fixes lookup name resolution)
  │ odataGet()   │◄──│ countByLookup()    │
  │              │   │ countByLookupValue()│
  └──────────────┘   └────────────────────┘
```

### Files

| File | Purpose | Temporary? |
|------|---------|:----------:|
| `services/dataverse/odataClient.ts` | Low-level OData client for raw Dataverse requests | No — needed until SDK supports `$apply` |
| `services/dataverse/fetchXmlAggregate.ts` | FetchXML aggregate helpers for lookup columns | **Yes** — remove when `$apply` supports lookups |

---

## Column Name Mapping

This is the root cause of needing two different approaches:

| Column Type | OData Name | Platform Name | `$apply` works? | FetchXML works? |
|-------------|-----------|---------------|:---:|:---:|
| Choice / Option Set | `js_publishingstatus` | `js_publishingstatus` | ✅ | ✅ |
| Lookup | `_js_jobposting_value` | `js_jobposting` | ❌ `0x80041103` | ✅ |
| String / Number | `js_title` | `js_title` | ✅ | ✅ |
| Date | `createdon` | `createdon` | ✅ | ✅ |

**Rule:** If the column is a **lookup**, use FetchXML aggregate via `fetchXmlAggregate.ts`.
For all other column types, prefer `$apply=groupby` via `odataGet()`.

The error when using `$apply` on a lookup:

```
Error code: 0x80041103
Message: 'js_JobApplication' entity doesn't contain attribute with Name = '_js_jobposting_value'
and NameMapping = 'Platform' (look up attribute by name is case-sensitive).
```

---

## Step 1: OData Client Module (`odataClient.ts`)

This module provides raw OData access to Dataverse via the Power Apps player host's
MessageChannel bridge — the same internal mechanism the generated SDK uses.

### Exports

| Export | Purpose |
|--------|---------|
| `odataGet(relativeUrl)` | High-level GET request (most common usage) |
| `getODataClient()` | Returns singleton client handle |
| `sendODataRequest(client, token, apiBase, url, method, body?)` | Low-level HTTP request |
| `parseJsonResponse(result)` | Parse ArrayBuffer/string/object response to JSON |
| `getInstanceUrl()` | Cached Dataverse instance URL discovery |
| `getAuthToken(client)` | Get auth token via client |
| `strictEncode(str)` | URL encoding matching SDK's format |

### Full Source Code

```typescript
// services/dataverse/odataClient.ts

/**
 * Raw OData client for Dataverse requests not supported by the generated SDK.
 *
 * The generated SDK (via @microsoft/power-apps/data) does not support OData
 * `$apply` aggregation queries or arbitrary POST actions. This module provides
 * a low-level OData client that communicates with the Power Apps player host
 * via a MessageChannel bridge — the same pattern the SDK uses internally
 * (see DefaultPowerAppsBridge.js & runtimeDataClient.js).
 */

import { Js_jobpostingsService } from "../../generated/services/Js_jobpostingsService";

// ── Client Infrastructure ────────────────────────────────────────────

interface PendingCallback {
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}

export interface ODataClientHandle {
  executePluginAsync: <T = unknown>(
    pluginName: string,
    pluginAction: string,
    params?: unknown[]
  ) => Promise<T>;
}

let clientPromise: Promise<ODataClientHandle> | null = null;
let instanceUrlPromise: Promise<string> | null = null;

/**
 * Returns a singleton OData client handle connected to the Power Apps player
 * host via a MessageChannel bridge. Establishes the connection on first call.
 */
export function getODataClient(): Promise<ODataClientHandle> {
  if (!clientPromise) {
    clientPromise = new Promise((resolve, reject) => {
      try {
        const channel = new MessageChannel();
        const callbacks: Record<string, PendingCallback> = {};
        let currentId = 0;
        const instanceId = Date.now().toString();
        let port: MessagePort | null = null;
        const queue: unknown[] = [];
        let antiCSRFToken = "";

        channel.port1.onmessage = (event: MessageEvent) => {
          const msg = event.data;
          if (msg && typeof msg.isPluginCall === "boolean") {
            if (msg.isPluginCall) {
              const cb = callbacks[msg.callbackId];
              if (cb) {
                if (msg.status === 1) cb.resolve(msg.args?.[0]);
                else if (msg.status !== 0) cb.reject(msg.args);
                delete callbacks[msg.callbackId];
              }
            }
          } else if (msg && msg.messageType === "initCommunication") {
            antiCSRFToken = msg.antiCSRFToken || "";
            port = channel.port1;
            for (const queued of queue) {
              (queued as Record<string, unknown>).antiCSRFToken = antiCSRFToken;
              port.postMessage(queued);
            }
            queue.length = 0;
            resolve({
              executePluginAsync: <T = unknown>(
                pluginName: string,
                pluginAction: string,
                params: unknown[] = []
              ): Promise<T> => {
                return new Promise<T>((res, rej) => {
                  const callbackId = `instanceId=${instanceId}_${pluginName}${currentId++}`;
                  callbacks[callbackId] = {
                    resolve: res as (v: unknown) => void,
                    reject: rej,
                  };
                  const message = {
                    isPluginCall: true,
                    callbackId,
                    service: pluginName,
                    action: pluginAction,
                    actionArgs: params,
                    antiCSRFToken,
                  };
                  if (port) {
                    port.postMessage(message);
                  } else {
                    queue.push(message);
                  }
                });
              },
            });
          }
        };

        window.parent.postMessage(
          { messageType: "initCommunicationWithPort", instanceId },
          "*",
          [channel.port2]
        );

        setTimeout(() => reject(new Error("OData client handshake timed out")), 10000);
      } catch (err) {
        reject(err);
      }
    });
  }
  return clientPromise;
}

// ── Encoding ─────────────────────────────────────────────────────────

export function strictEncode(str: string): string {
  return encodeURIComponent(str).replace(/\(/g, "%28").replace(/\)/g, "%29");
}

// ── OData HTTP Request ───────────────────────────────────────────────

/**
 * Sends an HTTP request to the Dataverse OData API.
 *
 * Critical format details (matching runtimeDataClient.js _executeRequest):
 * - Body must be a Blob (not plain string) for POST/PATCH
 * - 3rd param must be 'arraybuffer' (response type)
 * - Request config includes allowSessionStorage + returnDirectResponse
 * - BatchInfo.batchId defaults to '' (empty string)
 * - x-ms-protocol-semantics must be 'Dataverse' (NOT 'DataverseNative')
 */
export async function sendODataRequest(
  client: ODataClientHandle,
  token: string,
  apiBase: string,
  url: string,
  method: string,
  body?: string,
): Promise<unknown[]> {
  const encodedPath = strictEncode(url.replace(apiBase + "/", ""));

  const batchInfo = JSON.stringify({
    baseUrl: apiBase,
    encodedPath,
    headers: {
      Accept: "application/json",
      ...(method === "POST" || method === "PATCH"
        ? { "Content-Type": "application/json" }
        : {}),
    },
    batchId: "",
  });

  const headers: Record<string, string> = {
    Accept: "application/json",
    "x-ms-protocol-semantics": "Dataverse",
    Authorization: `dynamicauth ${token}`,
    BatchInfo: batchInfo,
  };

  const requestBody = body ? new Blob([body], { type: "application/json" }) : "";

  return client.executePluginAsync<unknown[]>(
    "AppHttpClientPlugin",
    "sendHttpAsync",
    [
      {
        url,
        method,
        requestSource: "PublishedApp",
        allowSessionStorage: true,
        returnDirectResponse: true,
        headers,
      },
      requestBody,
      "arraybuffer",
    ]
  );
}

// ── Response Parsing ─────────────────────────────────────────────────

export function parseJsonResponse(result: unknown[]): Record<string, unknown> {
  const data = (result as unknown as Record<string, unknown>).data ?? result;
  const responseArray = Array.isArray(data) ? data : [data];
  const body = responseArray.length > 1 ? responseArray[1] : responseArray[0];

  if (body instanceof ArrayBuffer) {
    const text = new TextDecoder().decode(body);
    return JSON.parse(text) as Record<string, unknown>;
  }
  if (typeof body === "string") {
    return JSON.parse(body) as Record<string, unknown>;
  }
  if (body && typeof body === "object") {
    return body as Record<string, unknown>;
  }
  throw new Error("Unexpected response body type: " + typeof body);
}

// ── Instance URL Discovery ───────────────────────────────────────────

export function getInstanceUrl(): Promise<string> {
  if (!instanceUrlPromise) {
    instanceUrlPromise = discoverInstanceUrl();
  }
  return instanceUrlPromise;
}

async function discoverInstanceUrl(): Promise<string> {
  const meta = await Js_jobpostingsService.getMetadata({
    metadata: ["LogicalName"],
  });
  const raw = meta.data as unknown as Record<string, unknown>;
  const ctx = raw["@odata.context"] as string | undefined;
  if (!ctx) {
    throw new Error("Missing @odata.context — cannot determine Dataverse instance URL");
  }
  const match = ctx.match(/^(https:\/\/[^/]+)/);
  if (!match) {
    throw new Error("Cannot parse instance URL from @odata.context: " + ctx);
  }
  return match[1];
}

// ── Auth Token ───────────────────────────────────────────────────────

export async function getAuthToken(client: ODataClientHandle): Promise<string> {
  return client.executePluginAsync<string>(
    "AppIdentityServicePlugin",
    "getAppDynamicResourceAccessTokenAsync",
    ["default.cds"]
  );
}

// ── High-level OData GET ─────────────────────────────────────────────

export async function odataGet(
  relativeUrl: string
): Promise<Record<string, unknown>> {
  const [client, instanceUrl] = await Promise.all([
    getODataClient(),
    getInstanceUrl(),
  ]);
  const token = await getAuthToken(client);
  const apiBase = `${instanceUrl}/api/data/v9.2`;
  const url = `${apiBase}/${relativeUrl}`;
  const result = await sendODataRequest(client, token, apiBase, url, "GET");
  return parseJsonResponse(result);
}
```

---

## Step 2: FetchXML Aggregate Module (`fetchXmlAggregate.ts`)

Temporary workaround for lookup column aggregation. Delete this file and switch to
`$apply=groupby` once Dataverse resolves lookup column names correctly in `$apply`.

### Exports

| Export | Purpose |
|--------|---------|
| `countByLookup(entitySetName, entityName, lookupAttr, countAttr)` | Grouped count by lookup → `Map<GUID, count>` |
| `countByLookupValue(entitySetName, entityName, lookupAttr, lookupValue, countAttr)` | Count where lookup = specific GUID |

### Full Source Code

```typescript
// services/dataverse/fetchXmlAggregate.ts

/**
 * FetchXML Aggregate Workaround for Lookup Column Aggregation
 *
 * TEMPORARY WORKAROUND — remove when no longer needed.
 *
 * $apply=groupby FAILS for lookup columns because Dataverse resolves
 * $apply attribute names via the platform layer (NameMapping='Platform'),
 * not the OData layer. E.g. _js_jobposting_value ≠ js_jobposting.
 * This causes error 0x80041103.
 *
 * FetchXML aggregate uses platform attribute names directly and works
 * correctly for all column types including lookups.
 *
 * When the SDK adds $apply support, or Dataverse fixes the lookup
 * column name resolution in $apply, delete this file and inline the
 * queries using $apply=groupby.
 */

import { odataGet } from "./odataClient";

/** A map of groupBy key → count */
export type CountsByKey = Map<string, number>;

/**
 * Counts records grouped by a lookup column using FetchXML aggregate.
 *
 * @param entitySetName  OData entity set name, e.g. "js_jobapplications"
 * @param entityName     Logical entity name in FetchXML, e.g. "js_jobapplication"
 * @param lookupAttr     Platform attribute name of the lookup, e.g. "js_jobposting"
 * @param countAttr      Attribute to count (primary key), e.g. "js_jobapplicationid"
 * @returns Map<lowercase-GUID, count>
 */
export async function countByLookup(
  entitySetName: string,
  entityName: string,
  lookupAttr: string,
  countAttr: string,
): Promise<CountsByKey> {
  const fetchXml = [
    '<fetch aggregate="true">',
    `<entity name="${entityName}">`,
    `<attribute name="${lookupAttr}" alias="groupKey" groupby="true" />`,
    `<attribute name="${countAttr}" alias="count" aggregate="count" />`,
    "</entity>",
    "</fetch>",
  ].join("");

  const response = await odataGet(
    `${entitySetName}?fetchXml=${encodeURIComponent(fetchXml)}`
  );

  const rows = (response.value as Array<Record<string, unknown>>) ?? [];
  const counts: CountsByKey = new Map();

  for (const row of rows) {
    // FetchXML aggregate may return the alias or the _alias_value OData convention
    const key = (row["groupKey"] ?? row["_groupKey_value"]) as string | undefined;
    const count = Number(row["count"]) || 0;
    if (key) {
      counts.set(key.toLowerCase(), count);
    }
  }

  return counts;
}

/**
 * Counts records where a lookup column equals a specific value.
 *
 * @param entitySetName  OData entity set name
 * @param entityName     Logical entity name in FetchXML
 * @param lookupAttr     Platform attribute name of the lookup
 * @param lookupValue    GUID to match
 * @param countAttr      Attribute to count
 * @returns count number
 */
export async function countByLookupValue(
  entitySetName: string,
  entityName: string,
  lookupAttr: string,
  lookupValue: string,
  countAttr: string,
): Promise<number> {
  const fetchXml = [
    '<fetch aggregate="true">',
    `<entity name="${entityName}">`,
    "<filter>",
    `<condition attribute="${lookupAttr}" operator="eq" value="${lookupValue}" />`,
    "</filter>",
    `<attribute name="${countAttr}" alias="count" aggregate="count" />`,
    "</entity>",
    "</fetch>",
  ].join("");

  const response = await odataGet(
    `${entitySetName}?fetchXml=${encodeURIComponent(fetchXml)}`
  );

  const rows = (response.value as Array<Record<string, unknown>>) ?? [];
  return Number(rows[0]?.["count"]) || 0;
}
```

---

## Step 3: Usage Patterns with Live Code

### Pattern 1: Count/GroupBy on Choice Columns — `$apply=groupby`

Use `odataGet()` with `$apply=groupby` for choice/option-set columns where the OData
name matches the platform name.

**Live code from `DataverseJobPostingService.getStatusCounts()`:**

```typescript
import { odataGet } from "./odataClient";

async getStatusCounts(): Promise<Record<string, number>> {
  try {
    const response = await odataGet(
      "js_jobpostings?$apply=groupby((js_publishingstatus),aggregate($count as count))"
    );
    const rows = (response.value as Array<{ js_publishingstatus: number; count: number }>) ?? [];
    const counts: Record<string, number> = { All: 0 };
    for (const row of rows) {
      const status = STATUS_FROM_INT[Number(row.js_publishingstatus)] ?? "Draft";
      counts[status] = row.count;
      counts.All += row.count;
    }
    return counts;
  } catch (err) {
    console.error("getStatusCounts failed:", err);
    throw new Error("Failed to load status counts");
  }
}
```

**Live code from `DataverseJobApplicationService.getStatusCounts()`:**

```typescript
async getStatusCounts(): Promise<Record<string, number>> {
  try {
    const response = await odataGet(
      "js_jobapplications?$apply=groupby((js_applicationstatus),aggregate($count as count))"
    );
    const rows = (response.value as Array<{ js_applicationstatus: number; count: number }>) ?? [];
    const counts: Record<string, number> = { All: 0 };
    for (const row of rows) {
      const status = APP_STATUS_FROM_INT[Number(row.js_applicationstatus)] ?? "New";
      counts[status] = row.count;
      counts.All += row.count;
    }
    return counts;
  } catch (err) {
    console.error("getStatusCounts failed:", err);
    throw new Error("Failed to load status counts");
  }
}
```

### Pattern 2: Count/GroupBy on Lookup Columns — FetchXML Aggregate

Use `countByLookup()` when grouping by a lookup/relationship column.

**Live code from `DataverseJobPostingService.fetchApplicationCounts()`:**

```typescript
import { countByLookup, countByLookupValue } from "./fetchXmlAggregate";

private async fetchApplicationCounts(): Promise<Map<string, number>> {
  try {
    return await countByLookup(
      "js_jobapplications", "js_jobapplication",
      "js_jobposting", "js_jobapplicationid"
    );
  } catch (err) {
    console.warn("Failed to fetch application counts — defaulting to 0", err);
    return new Map();  // graceful degradation
  }
}

/** Enrich an array of postings with application counts */
private async enrichWithCounts(postings: JobPosting[]): Promise<JobPosting[]> {
  if (postings.length === 0) return postings;
  const counts = await this.fetchApplicationCounts();
  return postings.map((p) => ({
    ...p,
    applicationCount: counts.get(p.id.toLowerCase()) ?? 0,  // lowercase GUID match
  }));
}
```

### Pattern 3: Count for a Single Lookup Value

Use `countByLookupValue()` when counting records for one specific parent.

**Live code from `DataverseJobPostingService.getById()`:**

```typescript
async getById(id: string): Promise<JobPosting | null> {
  try {
    const [result, appCount] = await Promise.all([
      Js_jobpostingsService.get(id, { select: LIST_SELECT }),
      countByLookupValue(
        "js_jobapplications", "js_jobapplication",
        "js_jobposting", id, "js_jobapplicationid"
      ).catch(() => 0),  // graceful fallback
    ]);
    if (!result.data) return null;
    const posting = mapToJobPosting(result.data);
    posting.applicationCount = appCount;
    return posting;
  } catch (err) {
    console.error("getById failed:", err);
    throw new Error("Failed to load job posting");
  }
}
```

### Pattern 4: OData POST Actions — File Block Download

Use `sendODataRequest()` for Dataverse actions that require POST with a JSON body.

**Live code from `DataverseJobApplicationService` file download:**

```typescript
import {
  getODataClient,
  getInstanceUrl,
  getAuthToken,
  sendODataRequest,
  parseJsonResponse,
} from "./odataClient";

async function downloadFileViaBlockApi(
  instanceUrl: string,
  recordId: string,
): Promise<ArrayBuffer> {
  const client = await getODataClient();
  const token = await getAuthToken(client);
  const apiBase = `${instanceUrl}/api/data/v9.2`;

  // Step 1: Initialize block download
  const initUrl = `${apiBase}/InitializeFileBlocksDownload`;
  const initBody = JSON.stringify({
    Target: {
      "@odata.type": "Microsoft.Dynamics.CRM.js_jobapplication",
      js_jobapplicationid: recordId,
    },
    FileAttributeName: "js_resume",
  });

  const initResult = await sendODataRequest(client, token, apiBase, initUrl, "POST", initBody);
  const initResponse = parseJsonResponse(initResult);
  const fileContinuationToken = initResponse.FileContinuationToken as string;
  const fileSizeInBytes = initResponse.FileSizeInBytes as number;

  if (!fileContinuationToken || !fileSizeInBytes) {
    throw new Error("InitializeFileBlocksDownload returned no token or file size");
  }

  // Step 2: Download blocks as base64
  const BLOCK_SIZE = 4 * 1024 * 1024; // 4 MB per block
  const chunks: Uint8Array[] = [];
  let offset = 0;

  while (offset < fileSizeInBytes) {
    const blockLength = Math.min(BLOCK_SIZE, fileSizeInBytes - offset);
    const downloadUrl = `${apiBase}/DownloadBlock`;
    const downloadBody = JSON.stringify({
      Offset: offset,
      BlockLength: blockLength,
      FileContinuationToken: fileContinuationToken,
    });

    const blockResult = await sendODataRequest(client, token, apiBase, downloadUrl, "POST", downloadBody);
    const blockResponse = parseJsonResponse(blockResult);
    const base64Data = blockResponse.Data as string;

    if (!base64Data) {
      throw new Error(`DownloadBlock returned no data at offset ${offset}`);
    }

    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    chunks.push(bytes);
    offset += blockLength;
  }

  // Step 3: Combine chunks
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const combined = new Uint8Array(totalLength);
  let pos = 0;
  for (const chunk of chunks) {
    combined.set(chunk, pos);
    pos += chunk.length;
  }
  return combined.buffer;
}
```

**Why block download instead of direct `$value`?** The Power Apps player MessageChannel
bridge corrupts raw binary responses — bytes > 127 get mangled through UTF-8
round-tripping (`U+FFFD` replacement character). The block API returns base64-encoded
strings in JSON, which safely survive text encoding.

### Pattern 5: OData POST Actions — File Block Upload

The mirror image of Pattern 4: writing a user-selected file **into** a Dataverse File
column (e.g. letting an applicant attach a résumé). Never PATCH the file bytes onto the
column as a normal string property, and never stuff base64 into a text/`Memo` column —
use the three-step block API so large files stream in 4 MB chunks that survive the
bridge's text encoding.

**Live code from `DataverseJobApplicationService` file upload:**

```typescript
import {
  getODataClient,
  getInstanceUrl,
  getAuthToken,
  sendODataRequest,
  parseJsonResponse,
} from "./odataClient";

async function uploadFileViaBlockApi(
  instanceUrl: string,
  recordId: string,
  file: File,
): Promise<void> {
  const client = await getODataClient();
  const token = await getAuthToken(client);
  const apiBase = `${instanceUrl}/api/data/v9.2`;

  // Step 1: Initialize block upload — returns a continuation token.
  const initBody = JSON.stringify({
    Target: {
      "@odata.type": "Microsoft.Dynamics.CRM.js_jobapplication",
      js_jobapplicationid: recordId,
    },
    FileAttributeName: "js_resume",
    FileName: file.name,
  });
  const initResult = await sendODataRequest(
    client, token, apiBase, `${apiBase}/InitializeFileBlocksUpload`, "POST", initBody,
  );
  const fileContinuationToken = parseJsonResponse(initResult).FileContinuationToken as string;
  if (!fileContinuationToken) {
    throw new Error("InitializeFileBlocksUpload returned no continuation token");
  }

  // Step 2: Upload each 4 MB block as base64, remembering its block id.
  const BLOCK_SIZE = 4 * 1024 * 1024;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const blockIds: string[] = [];
  for (let offset = 0, i = 0; offset < bytes.length; offset += BLOCK_SIZE, i += 1) {
    const chunk = bytes.subarray(offset, Math.min(offset + BLOCK_SIZE, bytes.length));
    let binary = "";
    for (let j = 0; j < chunk.length; j++) binary += String.fromCharCode(chunk[j]);
    // Block ids must be equal-length, base64, and unique per block.
    const blockId = btoa(String(i).padStart(16, "0"));
    blockIds.push(blockId);
    const uploadBody = JSON.stringify({
      BlockId: blockId,
      BlockData: btoa(binary),
      FileContinuationToken: fileContinuationToken,
    });
    await sendODataRequest(client, token, apiBase, `${apiBase}/UploadBlock`, "POST", uploadBody);
  }

  // Step 3: Commit the ordered block list to finalize the file.
  const commitBody = JSON.stringify({
    FileName: file.name,
    MimeType: file.type || "application/octet-stream",
    BlockList: blockIds,
    FileContinuationToken: fileContinuationToken,
  });
  await sendODataRequest(
    client, token, apiBase, `${apiBase}/CommitFileBlocksUpload`, "POST", commitBody,
  );
}
```

For files under 16 MB you may also PATCH the column directly with a
`Content-Type: application/octet-stream` body and an `x-ms-file-name` header, but the
block API is the safe default from a code app because it survives the MessageChannel
bridge and handles files of any size with one code path.

---

## Gotchas and Critical Details

### `window.powerAppsBridge` Does Not Exist at Runtime

The SDK creates the bridge internally in a module-scoped closure — there is no public
`window.powerAppsBridge` property. Do not attempt to access it directly. If you need to
communicate with the Power Apps host, use the documented SDK APIs (`getContext()`,
generated services) or implement your own `MessageChannel` bridge as described in
[Step 1](#step-1-odata-client-module-odataclientts).

### SDK `retrieveMultipleRecordsAsync` Loses Metadata

The SDK's `retrieveMultipleRecordsAsync` maps results to `data.value[]` but **drops**
`@odata.count` and `@odata.context` from the response. If you need total record counts
(e.g., for pagination), you must use the lower-level `odataGet()` / `sendODataRequest()`
bridge and parse the raw response yourself. This is why the delegate queries pattern
bypasses the generated service classes for aggregate and count queries.

### GUID Case Sensitivity

Dataverse returns GUIDs in inconsistent casing across different responses.
Always normalize to **lowercase** when using GUIDs as Map keys:

```typescript
// In the aggregate helper:
counts.set(key.toLowerCase(), count);

// In the consumer:
const count = counts.get(id.toLowerCase()) ?? 0;
```

### Error Handling — Graceful Degradation

Aggregate failures should **never** prevent the main page from rendering:

```typescript
// ✅ Good — fallback to empty Map
private async fetchApplicationCounts(): Promise<Map<string, number>> {
  try {
    return await countByLookup(...);
  } catch (err) {
    console.warn("Failed to fetch counts — defaulting to 0", err);
    return new Map();
  }
}

// ✅ Good — .catch(() => 0) for parallel count
const [result, appCount] = await Promise.all([
  service.get(id),
  countByLookupValue(...).catch(() => 0),
]);

// ❌ Bad — uncaught aggregate error crashes the page
const counts = await countByLookup(...);  // throws → page dies
```

### `sendODataRequest` Format Requirements

These 5 details must **exactly match** the SDK's `runtimeDataClient.js _executeRequest()`
or the Power Apps player host will reject the request:

1. **Body as Blob** — `new Blob([body], { type: "application/json" })`, not a plain string
2. **Response type** — `'arraybuffer'` as 3rd parameter
3. **Session storage** — `allowSessionStorage: true` + `returnDirectResponse: true`
4. **Batch ID** — `batchId: ""` (empty string, NOT a UUID)
5. **Protocol semantics** — `x-ms-protocol-semantics: 'Dataverse'` (NOT `'DataverseNative'`)

### Instance URL Discovery

The Dataverse instance URL (e.g. `https://org.crm.dynamics.com`) is discovered by calling
`getMetadata()` on any table and parsing `@odata.context` from the response. This is
cached for the entire app lifetime — it never changes mid-session.

---

## When to Remove `fetchXmlAggregate.ts`

Delete `fetchXmlAggregate.ts` and replace its calls with `$apply=groupby` when
**either** of these is true:

1. **The Power Apps SDK adds `$apply` support** — check if `convertOptionsToQueryString`
   handles an `apply` parameter.
2. **Dataverse fixes lookup name resolution in `$apply`** — test by running:

   ```
   GET /api/data/v9.2/js_jobapplications?$apply=groupby((_js_jobposting_value),aggregate($count as count))
   ```

   If it returns grouped results instead of error `0x80041103`, the fix is in.

The replacement:

```typescript
// Before (FetchXML workaround):
const counts = await countByLookup(
  "js_jobapplications", "js_jobapplication",
  "js_jobposting", "js_jobapplicationid"
);

// After (once $apply supports lookups):
const response = await odataGet(
  "js_jobapplications?$apply=groupby((_js_jobposting_value),aggregate($count as count))"
);
```

---

## Anti-Patterns

| ❌ Don't | ✅ Do Instead |
|----------|--------------|
| Fetch all records with `$top=5000` and count in JS | Use `$apply=groupby` or FetchXML aggregate |
| Use `$apply=groupby` on lookup columns | Use `countByLookup()` from `fetchXmlAggregate.ts` |
| Use `_js_xxx_value` names in FetchXML | Use platform names like `js_xxx` |
| Compare GUIDs without normalizing case | Always `.toLowerCase()` before Map operations |
| Let aggregate failures crash the page | Catch and return empty/default fallback |
| Send POST body as a plain string | Wrap in `new Blob([body], { type: "application/json" })` |
| Use `batchId: crypto.randomUUID()` | Use `batchId: ""` (empty string) |
| Use `x-ms-protocol-semantics: 'DataverseNative'` | Use `'Dataverse'` |
