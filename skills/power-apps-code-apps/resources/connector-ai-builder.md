# AI Builder Prompts — Code Apps

Guide for invoking AI Builder prompts (including Code Interpreter–enabled prompts)
from a Power Apps Code App using the raw OData Predict action.

> **Source:** Pattern derived from Microsoft's
> [CodeInterpreterControl](https://github.com/microsoft/PowerApps-Samples/tree/master/component-framework/CodeInterpreterControl)
> PCF sample, adapted for Code Apps using the `odataClient.ts` MessageChannel bridge.

---

## Overview

AI Builder prompts are stored as `msdyn_AIModel` records in Dataverse. Each model
exposes a bound `Predict` action via OData that accepts named inputs and returns
structured text or file outputs. Because the generated Code App SDK has no built-in
AI Builder service, you call the Predict action directly via `sendODataRequest` from
`odataClient.ts` (see `delegate-queries.md`).

---

## Prerequisites

1. **AI Builder must be enabled** in the target environment.
2. **Code Interpreter** (if used) must be enabled by an admin — see
   [Administration of code interpreter](https://learn.microsoft.com/microsoft-copilot-studio/code-interpreter-for-prompts#administration-of-code-interpreter).
3. **Prompt must exist** as an AI Model in the environment. Create prompts via
   Copilot Studio or the AI Hub in make.powerapps.com.
4. **Know the Model ID** — the `msdyn_aimodelid` GUID from the `msdyn_AIModel` table.
   Query it via OData if unknown:

   ```
   msdyn_aimodels?$filter=msdyn_name eq 'Your Prompt Name'&$select=msdyn_aimodelid,msdyn_name
   ```

5. **Prompt inputs must match exactly.** Input parameter names are **case-sensitive**.
   The CodeInterpreterControl sample uses a single input named `RecordId`.

---

## API Endpoint

```
POST {instanceUrl}/api/data/v9.2/msdyn_aimodels({modelId})/Microsoft.Dynamics.CRM.Predict
```

---

## Request Body Format

```json
{
  "version": "2.0",
  "requestv2": {
    "@odata.type": "#Microsoft.Dynamics.CRM.expando",
    "InputName1": "value1",
    "InputName2": "value2"
  }
}
```

- `version` must be `"2.0"` for the v2 response format.
- `requestv2` must include `"@odata.type": "#Microsoft.Dynamics.CRM.expando"`.
- Every key inside `requestv2` (besides the `@odata.type`) maps to a prompt input.
  Names are **case-sensitive** and must match the prompt definition exactly.

---

## Response Shape

```typescript
interface PredictResponse {
  responsev2?: {
    predictionOutput?: {
      /** Text output from the prompt */
      structuredOutput?: {
        text?: string;    // The generated text / HTML / JSON
        mimetype?: string;
      };
      /** File outputs (Code Interpreter prompts) */
      files?: Array<{
        base64_content: string;
        content_type: string;  // e.g. "application/pdf", "text/html"
        file_name: string;
      }>;
    };
  };
}
```

- **Text prompts** return `responsev2.predictionOutput.structuredOutput.text`.
- **Code Interpreter prompts** may return `files[]` with base64-encoded content
  (PDF, DOCX, XLSX, PPTX, HTML+JS visualizations) and/or `structuredOutput.text`.

---

## Code App Implementation

### Step 1 — Add an `odataPost` helper to `odataClient.ts`

If `odataClient.ts` (from `delegate-queries.md`) only has `odataGet`, add a POST helper:

```typescript
// Add to services/dataverse/odataClient.ts

export async function odataPost(
  relativeUrl: string,
  body: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const [client, instanceUrl] = await Promise.all([
    getODataClient(),
    getInstanceUrl(),
  ]);
  const token = await getAuthToken(client);
  const apiBase = `${instanceUrl}/api/data/v9.2`;
  const url = `${apiBase}/${relativeUrl}`;
  const result = await sendODataRequest(
    client, token, apiBase, url, "POST", JSON.stringify(body)
  );
  return parseJsonResponse(result);
}
```

### Step 2 — AI Prompt Service

```typescript
// services/ai/aiPromptService.ts

import { odataPost, odataGet } from "../dataverse/odataClient";

// ── Types ────────────────────────────────────────────────────────────

export interface AiPromptFileOutput {
  base64_content: string;
  content_type: string;
  file_name: string;
}

export interface AiPromptResult {
  text?: string;
  mimetype?: string;
  files?: AiPromptFileOutput[];
}

// ── Public API ───────────────────────────────────────────────────────

/**
 * Invokes an AI Builder prompt via the Predict action.
 *
 * @param modelId   - The msdyn_aimodelid GUID of the prompt.
 * @param inputs    - Key/value pairs matching the prompt's input parameters (case-sensitive names).
 * @returns Parsed result with optional text and file outputs.
 */
export async function invokeAiPrompt(
  modelId: string,
  inputs: Record<string, unknown>
): Promise<AiPromptResult> {
  const response = await odataPost(
    `msdyn_aimodels(${modelId})/Microsoft.Dynamics.CRM.Predict`,
    {
      version: "2.0",
      requestv2: {
        "@odata.type": "#Microsoft.Dynamics.CRM.expando",
        ...inputs,
      },
    }
  );

  const responsev2 = response.responsev2 as Record<string, unknown> | undefined;
  const predictionOutput = responsev2?.predictionOutput as Record<string, unknown> | undefined;
  const structuredOutput = predictionOutput?.structuredOutput as Record<string, unknown> | undefined;
  const files = predictionOutput?.files as AiPromptFileOutput[] | undefined;

  return {
    text: structuredOutput?.text as string | undefined,
    mimetype: structuredOutput?.mimetype as string | undefined,
    files,
  };
}

/**
 * Looks up a prompt's model ID by display name.
 * Returns the first matching msdyn_aimodelid or undefined.
 */
export async function findPromptModelId(
  promptName: string
): Promise<string | undefined> {
  const result = await odataGet(
    `msdyn_aimodels?$filter=msdyn_name eq '${encodeURIComponent(promptName)}'&$select=msdyn_aimodelid,msdyn_name&$top=1`
  );
  const records = (result.value as Array<Record<string, unknown>>) ?? [];
  return records[0]?.msdyn_aimodelid as string | undefined;
}
```

### Step 3 — React Hook

```typescript
// hooks/useAiPrompt.ts

import { useQuery } from "@tanstack/react-query";
import { invokeAiPrompt, AiPromptResult } from "../services/ai/aiPromptService";

/**
 * React Query hook for invoking an AI Builder prompt.
 *
 * @param modelId - The prompt's model GUID.
 * @param inputs  - Prompt input parameters (case-sensitive keys).
 * @param options - Optional: enabled flag to defer execution.
 */
export function useAiPrompt(
  modelId: string | undefined,
  inputs: Record<string, unknown>,
  options?: { enabled?: boolean }
) {
  return useQuery<AiPromptResult>({
    queryKey: ["ai-prompt", modelId, inputs],
    queryFn: () => invokeAiPrompt(modelId!, inputs),
    enabled: (options?.enabled ?? true) && !!modelId,
    staleTime: Infinity, // AI responses don't go stale — refetch explicitly
    retry: false,        // AI calls are expensive; don't auto-retry
  });
}
```

### Step 4 — Usage Example

```tsx
// Example: Summarize a record using an AI prompt

function RecordSummary({ recordId }: { recordId: string }) {
  const MODEL_ID = "b412c9a3-1b4f-45c4-956d-33bd4412be33"; // Your prompt's model ID

  const { data, isLoading, error } = useAiPrompt(
    MODEL_ID,
    { RecordId: recordId }  // Input names are case-sensitive
  );

  if (isLoading) return <Spinner label="Generating summary…" />;
  if (error) return <Text>Failed to generate summary.</Text>;

  return (
    <div>
      {data?.text && <div dangerouslySetInnerHTML={{ __html: data.text }} />}
      {data?.files?.map((file, i) => (
        <a
          key={i}
          href={`data:${file.content_type};base64,${file.base64_content}`}
          download={file.file_name}
        >
          Download {file.file_name}
        </a>
      ))}
    </div>
  );
}
```

> **Security note:** Only use `dangerouslySetInnerHTML` when the AI prompt output is
> trusted (i.e., your own prompt, not user-supplied). For untrusted content, sanitize
> with DOMPurify or render as plain text.

---

## IoC Pattern Integration

To follow the IoC development pattern, define an interface and an in-memory implementation:

```typescript
// services/interfaces/IAiPromptService.ts

export interface IAiPromptService {
  invoke(modelId: string, inputs: Record<string, unknown>): Promise<AiPromptResult>;
}
```

```typescript
// services/in-memory/InMemoryAiPromptService.ts

import { IAiPromptService } from "../interfaces/IAiPromptService";
import { AiPromptResult } from "../ai/aiPromptService";

export class InMemoryAiPromptService implements IAiPromptService {
  async invoke(_modelId: string, _inputs: Record<string, unknown>): Promise<AiPromptResult> {
    // Simulate a delay
    await new Promise(r => setTimeout(r, 1500));
    return {
      text: "<p>This is a <strong>mock AI response</strong> for local development.</p>",
      mimetype: "text/html",
    };
  }
}
```

Register and swap implementations via the service registry as described in
the `ioc-development-pattern` skill.

---

## Gotchas

| Issue | Detail |
|-------|--------|
| **Input names are case-sensitive** | `RecordId` ≠ `recordId` ≠ `recordid`. Must match prompt definition exactly. |
| **Model ID is a GUID** | Use `msdyn_aimodelid` from the `msdyn_AIModel` table — not the display name. |
| **Code Interpreter must be admin-enabled** | Won't work until an admin enables it in the environment settings. |
| **Calls can be slow** | AI prompts may take 10–60 seconds. Use loading spinners and `retry: false`. |
| **File outputs are base64** | Decode or use `data:` URIs. Large files consume significant memory. |
| **Prompt must be published** | Draft/unpublished prompts return errors. |
| **v9.0 vs v9.2** | Both work for the Predict action. Use v9.2 for consistency with other Code App OData calls. |
| **HTML output may contain scripts** | Code Interpreter HTML+JS visualizations include `<script>` tags — render in a sandboxed iframe if untrusted. |
