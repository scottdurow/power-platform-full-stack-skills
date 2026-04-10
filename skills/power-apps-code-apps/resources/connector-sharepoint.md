# SharePoint Online Connector — Code Apps

Guide for connecting Power Apps Code Apps to SharePoint Online via the `sharepointonline` connector.

> **API ID:** `sharepointonline`
> **Connector type:** Tabular (requires `-c`, `-d`, and `-t`)

---

## Add Connector

### Discover Sites and Lists

```bash
# List available SharePoint sites the user has access to
pac code list-datasets -a sharepointonline -c <connection-id>

# List available lists/document libraries at a specific site
pac code list-tables -a sharepointonline -c <connection-id> -d '<site-url>'
```

### Add Data Source

```bash
pac code add-data-source -a sharepointonline -c <connection-id> -d '<site-url>' -t '<list-name>'
```

Run for each list or library the user needs. The `-d` (dataset) is the SharePoint site URL, `-t` (table) is the list/library name.

---

## Column Name Encoding (Critical)

SharePoint column names in the API may differ from display names:

| Display Name | API Name | Encoding Rule |
|---|---|---|
| `My Column` | `My_x0020_Column` | Spaces become `_x0020_` |
| `Status (Active)` | `Status_x0020__x0028_Active_x0029_` | Special characters are hex-encoded |
| `Title` | `Title` | Single-word names are unchanged |

Always check the generated model file for the actual property names:

```bash
grep -n "interface" src/generated/models/SharePointOnlineModel.ts
```

---

## Choice Columns Use Strings

Unlike Dataverse (which uses integer option set values), SharePoint choice columns use **string values**:

```typescript
// SharePoint — use string values
item.Status = "Active";      // Correct
item.Priority = "High";      // Correct

// NOT integer codes like Dataverse
item.Status = 1;             // WRONG for SharePoint
```

---

## Common Operations

```typescript
// Get items from a SharePoint list
const items = await SharePointOnlineService.GetItems({
  dataset: "https://contoso.sharepoint.com/sites/your-site",
  table: "Your List Name"
});

// Create a new list item
await SharePointOnlineService.PostItem({
  dataset: "https://contoso.sharepoint.com/sites/your-site",
  table: "Your List Name",
  item: {
    Title: "New Item",
    Description: "Item description",
    Status: "Active"
  }
});

// Get files from a document library
const files = await SharePointOnlineService.ListFolder({
  dataset: "https://contoso.sharepoint.com/sites/your-site",
  id: "Shared Documents" // Library name or folder ID
});

// Get file content
const content = await SharePointOnlineService.GetFileContent({
  dataset: "https://contoso.sharepoint.com/sites/your-site",
  id: "file-server-relative-url"
});
```

**Key points:**

- `dataset` is always the full SharePoint site URL
- `table` is the list display name for list operations
- Document library operations use folder/file IDs or server-relative URLs

---

## Creating SharePoint Lists (via Graph API)

If the user needs to create new SharePoint lists before connecting, this requires the Microsoft Graph API with **Sites.Manage.All** permission:

```powershell
# Authenticate via Azure CLI
az account show   # Verify logged in

# Get site ID
$siteUrl = "https://<tenant>.sharepoint.com/sites/<site-name>"
$token = az account get-access-token --resource "https://graph.microsoft.com" --query accessToken -o tsv
$headers = @{ Authorization = "Bearer $token" }

# List existing lists (check before creating)
$existingLists = Invoke-RestMethod -Uri "https://graph.microsoft.com/v1.0/sites/$siteId/lists?`$select=id,displayName,description,list&`$filter=list/hidden eq false" -Headers $headers

# Create a new list
$body = @{
  displayName = "My New List"
  list = @{ template = "genericList" }
  columns = @(
    @{ name = "Status"; text = @{} }
    @{ name = "Priority"; choice = @{ choices = @("High", "Medium", "Low") } }
  )
} | ConvertTo-Json -Depth 5

Invoke-RestMethod -Method Post -Uri "https://graph.microsoft.com/v1.0/sites/$siteId/lists" -Headers $headers -Body $body -ContentType "application/json"
```

After creating lists, re-run `pac code list-tables` to discover them for `add-data-source`.

---

## Navigating the Generated Service

```bash
grep -n "async \w\+" src/generated/services/SharePointOnlineService.ts
```
