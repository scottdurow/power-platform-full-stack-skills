# Microsoft Teams Connector — Code Apps

Guide for connecting Power Apps Code Apps to Microsoft Teams via the `teams` connector.

> **API ID:** `teams`
> **Connector type:** Nontabular

---

## Add Connector

```bash
pac code add-data-source -a teams -c <connection-id>
```

---

## Common Operations

### PostMessageToConversation — Send a Chat Message

Sends a chat message via Flow bot:

```typescript
await TeamsService.PostMessageToConversation({
  "Post as": "Flow bot",
  "Post in": "Chat with Flow bot",
  "Post message request": {
    recipient: "<recipient-upn-or-id>", // UPN (e.g., user@contoso.com) or Entra object ID
    messageBody: "<p>HTML message</p>", // HTML format
    isAlert: false,
    feedbackLoopEnabled: false
  }
});
```

**Parameter details:**

| Parameter | Type | Description |
|---|---|---|
| `Post as` | string | `"Flow bot"` — the bot identity sending the message |
| `Post in` | string | `"Chat with Flow bot"` — the conversation type |
| `recipient` | string | User's UPN (email) or Entra object ID |
| `messageBody` | string | HTML-formatted message body |
| `isAlert` | boolean | Whether to send as an alert/important message |
| `feedbackLoopEnabled` | boolean | Whether to enable feedback loop on the message |

---

## Navigating the Generated Service

```bash
grep -n "async \w\+" src/generated/services/TeamsService.ts
```
