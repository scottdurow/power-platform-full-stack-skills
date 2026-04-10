# Microsoft Copilot Studio Connector — Code Apps

Guide for connecting Power Apps Code Apps to Copilot Studio agents via the `microsoftcopilotstudio` connector.

> **API ID:** `microsoftcopilotstudio`
> **Connector type:** Nontabular

---

## Add Connector

```bash
pac code add-data-source -a microsoftcopilotstudio -c <connection-id>
```

---

## Agent Setup Prerequisites

These are manual steps the user must complete in Copilot Studio **before** the connector will work:

1. **Publish the agent**: In Copilot Studio, click **Channels** → select **Teams** → add to Teams → click **Publish**.
2. **Get the agent name**: Under Channels, click **"Web app"**. The connection string URL contains the agent name. Example:

   ```
   https://...api.powerplatform.com/copilotstudio/dataverse-backed/authenticated/bots/cr3e1_myAgent/conversations?...
   ```

   The agent name is `cr3e1_myAgent`.

---

## Endpoint Status — Known Issues

| Endpoint | Path | Status | Notes |
|----------|------|--------|-------|
| `ExecuteCopilot` | `/execute` | **DO NOT USE** | Fire-and-forget — only returns `ConversationId`, not the actual response |
| `ExecuteCopilotAsync` | `/executeAsync` | **DO NOT USE** | Returns 502 "Cannot read server response" errors |
| `ExecuteCopilotAsyncV2` | `/proactivecopilot/executeAsyncV2` | **Working** | Only reliable endpoint — same as Power Automate's "Execute Agent and wait" action |
| Conversation turn model | `/conversations/{ConversationId}` | **DO NOT USE** | Only works after `/execute`, which doesn't provide responses |

**Response casing varies** — check all variations: `conversationId`, `ConversationId`, `conversationID`.

---

## ExecuteCopilotAsyncV2 — Execute Agent and Wait

This is the **only** endpoint that reliably returns agent responses synchronously.

```typescript
const result = await MicrosoftCopilotStudioService.ExecuteCopilotAsyncV2({
  message: "Your prompt or data here", // Can be a JSON string
  notificationUrl: "https://notificationurlplaceholder" // Required by API but unused; any URL works
});

// Response structure:
// result.responses — Array of response strings from the agent
// result.conversationId — The conversation ID
// result.lastResponse — The last response from the agent
// result.completed — Boolean indicating if the agent finished
```

### Parsing Agent Responses

Agents often return responses as JSON strings. Parse the `responses` array to extract meaningful data:

```typescript
const agentResponse = result.responses?.[0];
if (agentResponse) {
  const parsed = JSON.parse(agentResponse);
  // Extract specific fields, e.g., parsed.trend_summary
}
```

---

## Navigating the Generated Service

```bash
grep -n "async \w\+" src/generated/services/MicrosoftCopilotStudioService.ts
```
