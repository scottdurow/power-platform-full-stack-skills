# Azure DevOps Connector — Code Apps

Guide for connecting Power Apps Code Apps to Azure DevOps via the `azuredevops` connector.

> **API ID:** `azuredevops`
> **Connector type:** Nontabular

---

## Add Connector

```bash
pac code add-data-source -a azuredevops -c <connection-id>
```

---

## HttpRequest Fix (Required)

The generated code has a **known bug**: the `HttpRequest` method uses `parameters` as the parameter name, but the Azure DevOps API expects `body`. You must rename `parameters` to `body` in **3 specific files** after adding the connector.

> **Note:** This is one of the rare cases where editing `src/generated/` files is required.

### File 1: `src/generated/services/AzureDevOpsService.ts`

Find the `HttpRequest` method. Rename the parameter and its usage:

```typescript
// BEFORE (generated):
async HttpRequest(parameters: any) {
  const params = { parameters: parameters, ... };

// AFTER (fixed):
async HttpRequest(body: any) {
  const params = { body: body, ... };
```

### File 2: `.power/appschemas/dataSourceInfo.ts`

Find the `visualstudioteamservices` → `HttpRequest` → `parameters` section. Rename the property key:

```typescript
// BEFORE (generated):
HttpRequest: {
  parameters: {
    parameters: { ... }

// AFTER (fixed):
HttpRequest: {
  parameters: {
    body: { ... }
```

### File 3: `.power/schemas/visualstudioteamservices/visualstudioteamservices.Schema.json`

Find the `/{connectionId}/httprequest` → `post` → `parameters` array. Change the `name` field:

```json
// BEFORE (generated):
{ "name": "parameters", "in": "body", ... }

// AFTER (fixed):
{ "name": "body", "in": "body", ... }
```

---

## Common Operations

### HttpRequest — Arbitrary Azure DevOps REST API Calls

```typescript
await AzureDevOpsService.HttpRequest({
  Uri: "https://dev.azure.com/{org}/{project}/_apis/wit/wiql?api-version=7.2",
  Method: "POST",
  Body: JSON.stringify({
    query:
      "SELECT [System.Id], [System.Title] FROM WorkItems WHERE [System.TeamProject] = @project"
  })
});
```

**Docs:** [Azure DevOps REST API](https://learn.microsoft.com/en-us/rest/api/azure/devops/?view=azure-devops-rest-7.2)

---

## Navigating the Generated Service

The generated `AzureDevOpsService.ts` can be large. Use targeted searches:

```bash
grep -n "async \w\+" src/generated/services/AzureDevOpsService.ts
```
