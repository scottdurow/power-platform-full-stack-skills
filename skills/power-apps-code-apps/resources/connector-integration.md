````markdown
# Connector Integration for Code Apps

## Contents

- [Connector Types](#connector-types)
- [Prerequisites](#prerequisites)
- [Step 1: List Available Connections](#step-1-list-available-connections)
- [Step 2: Add Connector Data Source](#step-2-add-connector-data-source)
- [Step 3: Generated Files](#step-3-generated-files)
- [Step 4: Service Layer Wrapper](#step-4-service-layer-wrapper)
- [Connection References for ALM](#connection-references-for-alm)
- [Removing a Data Source](#removing-a-data-source)
- [Called from Another Skill](#called-from-another-skill)
- [Troubleshooting](#troubleshooting)
Guide for connecting Power Apps Code Apps to Power Platform connectors (non-Dataverse data sources)
such as SQL Server, SharePoint, Office 365 Users, and others.

> **SDK Note:** Compatible with `@microsoft/power-apps` SDK v1.0.3+.
> Do NOT call `initialize()` — it was removed in SDK v1.0.

---

## Connector Types

Power Platform connectors fall into two categories. The CLI commands and parameters differ significantly between them.

### Tabular Connectors

Provide table-like CRUD access (similar to Dataverse). These require **`-c` (connection ID), `-d` (dataset), and `-t` (table)** when adding via `pac code add-data-source`:

```bash
pac code add-data-source -a <api-name> -c <connection-id> -d '<dataset>' -t '<table>'
```

| Connector | API ID | Requires |
|-----------|--------|----------|
| SQL Server | `shared_sql` | Connection ID, table name, dataset (database) |
| SharePoint Online | `shared_sharepointonline` | Connection ID, list name, site URL |
| Azure Data Explorer | `shared_kusto` | Connection ID, table, cluster |

### Nontabular Connectors

Provide method/function-based APIs (no tables). These require only **`-c` (connection ID)** — no `-d` or `-t`:

```bash
pac code add-data-source -a <api-name> -c <connection-id>
```

| Connector | API ID | Typical Methods |
|-----------|--------|-----------------|
| Office 365 Users | `shared_office365users` | MyProfile, SearchUser, UserPhoto |
| Office 365 Groups | `shared_office365groups` | ListGroups, GetGroup |
| OneDrive for Business | `shared_onedriveforbusiness` | ListFiles, GetFile |
| Microsoft Teams | `shared_teams` | GetChannels, SendMessage |
| MSN Weather | `shared_msnweather` | CurrentWeather, Forecast |
| Microsoft Translator | `shared_microsofttranslator` | Translate, DetectLanguage |

---

## Prerequisites

1. **Connection exists** in the Power Platform environment
2. **Connection ID** — find using `pac connection list`
3. For tabular connectors: **table name** and **dataset** (database name, site URL, etc.)

---

## Step 1: List Available Connections

```bash
pac connection list
```

If the needed connection doesn't exist, the user must create it in the Power Apps portal:
- Construct the URL using the active environment ID: `https://make.powerapps.com/environments/<environment-id>/connections`
- Click **+ New connection** → search for the connector → Create
- Re-run `pac connection list` to get the new connection ID

**Valid auth verification commands:** Use `pac auth list` to verify authentication — NOT `pac auth check` (which does not exist).

---

## Step 2: Add Connector Data Source

### Nontabular Connectors

```bash
pac code add-data-source -a <api-id> -c <connection-id>
```

Example (Office 365 Users):
```bash
pac code add-data-source -a shared_office365users -c abc123-def456
```

### Tabular Connectors

First, discover available datasets and tables:

```bash
# List datasets (databases, sites, etc.)
pac code list-datasets -a <api-id> -c <connection-id>

# List tables within a dataset
pac code list-tables -a <api-id> -c <connection-id> -d <dataset>
```

Then add the data source:

```bash
pac code add-data-source -a <api-id> -c <connection-id> -t <table-name> -d <dataset>
```

Examples:

```bash
# SQL Server
pac code add-data-source -a shared_sql -c <connection-id> -t dbo.Users -d myDatabase

# SharePoint
pac code add-data-source -a shared_sharepointonline -c <connection-id> -t Tasks -d <site-url>
```

### SQL Stored Procedures

```bash
pac code add-data-source -a shared_sql -c <connection-id> -d <database> -sp <stored-procedure-name>
```

---

## Step 3: Generated Files

After adding a connector data source, the CLI generates:

- `src/generated/models/<Name>Model.ts` — TypeScript type definitions
- `src/generated/services/<Name>Service.ts` — Service class with methods

**NEVER modify files in `src/generated/`.** They are auto-regenerated when the schema changes.

### Navigating Large Generated Files

Generated service files can be thousands of lines. **Do NOT read the entire file.** Instead, use targeted searches:

1. **List available methods:**
   ```
   grep -n "async \w\+" src/generated/services/<Connector>Service.ts
   ```

2. **Find a specific method** and read just that section:
   ```
   grep -n -A 20 "async GetEventsCalendarViewV2" src/generated/services/Office365OutlookService.ts
   ```

3. **Find parameter types** in the models file:
   ```
   grep -n -A 30 "interface CalendarEventHtmlClient" src/generated/models/Office365OutlookModel.ts
   ```

This avoids context window bloat and is much faster than reading entire generated files.

### Connector-Specific Resources

For detailed per-connector code examples, parameter signatures, known issues, and workarounds, see:

| Connector | Resource | Key Content |
|-----------|----------|-------------|
| Azure DevOps | `resources/connector-azuredevops.md` | HttpRequest `parameters→body` fix (3-file edit) |
| Copilot Studio | `resources/connector-copilot-studio.md` | Working endpoints, known broken endpoints |
| SharePoint | `resources/connector-sharepoint.md` | Column encoding, choice fields, list creation |
| Office 365 Outlook | `resources/connector-office365.md` | Calendar/email/contact method tables |
| Excel Online | `resources/connector-excel.md` | Flat body pattern, OneDrive vs SharePoint |
| Teams | `resources/connector-teams.md` | PostMessageToConversation pattern |

---

## Step 4: Service Layer Wrapper

Always wrap generated connector services. See the `ui-vite-react` skill for the general service layer pattern.

### Nontabular Connector Example (Office 365 Users)

```typescript
// src/features/profile/models/UserProfile.ts
export interface UserProfile {
  id: string;
  displayName: string;
  jobTitle: string | null;
  email: string;
  username: string;
}
```

```typescript
// src/features/profile/services/UserProfileService.ts
import { Office365UsersService } from "../../generated/services/Office365UsersService";
import type { UserProfile } from "../models/UserProfile";

export class UserProfileService {
  static async getCurrentUserProfile(): Promise<UserProfile> {
    try {
      const profile = (
        await Office365UsersService.MyProfile_V2(
          "id,displayName,jobTitle,mail,userPrincipalName"
        )
      ).data;

      return {
        id: profile.id,
        displayName: profile.displayName,
        jobTitle: profile.jobTitle ?? null,
        email: profile.mail,
        username: profile.userPrincipalName,
      };
    } catch (error) {
      console.error("Failed to fetch user profile:", error);
      throw new Error("Unable to load your profile. Please try again.");
    }
  }

  static async getUserPhoto(userId: string): Promise<string | null> {
    try {
      const photoData = (await Office365UsersService.UserPhoto_V2(userId)).data;
      return `data:image/jpeg;base64,${photoData}`;
    } catch (error) {
      console.warn("Photo not available for user:", userId);
      return null; // Graceful degradation — don't fail the entire operation
    }
  }
}
```

### Tabular Connector Example (SQL Server)

Tabular connectors follow the same CRUD pattern as Dataverse. Wrap with service layer, use DTOs, handle errors.

### Tabular Connector Example (SharePoint)

SharePoint connectors may return expanded objects. Use `getReferencedEntity` for lookup fields:

```typescript
// If a SharePoint column is a lookup (Person, Lookup), the generated service may
// expose a getReferencedEntity method to fetch the expanded object.
const expandedItem = await SharePointService.getReferencedEntity(itemId, "Author");
```

---

## Connection References for ALM

For better Application Lifecycle Management (promoting solutions across Dev → Test → Prod), use
**connection references** instead of hardcoded connection IDs:

```bash
# List connection references in a solution
pac code list-connection-references -s <solution-id>

# Add data source using connection reference (instead of -c <connection-id>)
pac code add-data-source -a <api-id> -cr <connection-reference-logical-name> -s <solution-id>
```

**Benefits:**
- Connections can be reconfigured per environment without code changes
- Better governance — admins control connections at environment level
- No secrets or connection IDs in source control
- Smoother Dev → Test → Prod promotion

---

## Removing a Data Source

```bash
# Remove tabular/nontabular data source
pac code delete-data-source -a <api-id> -ds <data-source-name>

# Remove stored procedure
pac code delete-data-source -a <api-id> -ds <data-source-name> -sp <stored-procedure-name>
```

**Note:** This removes generated files. You must manually delete custom service layers, hooks, and components.

---

## Called from Another Skill

When a connector resource is loaded because another skill (e.g., `team-planning`, IoC swap) needs it:

1. **Check for context passed by the caller.** If the calling skill provided connection IDs, table names, or other parameters, use them — don't re-ask the user.
2. **Skip redundant questions.** If the caller already confirmed the environment, auth, and connection, don't repeat those checks.
3. **Still read prerequisite sections** (connector type, CLI commands) but skip information-gathering questions that were already answered.

This avoids circular prompts when multiple skills compose together.

---

## Troubleshooting

### Connection Not Found

```bash
pac connection list
# If missing → create in Power Apps portal at https://make.powerapps.com → Connections
```

### Table/Dataset Not Found

```bash
pac code list-datasets -a <api-id> -c <connection-id>
pac code list-tables -a <api-id> -c <connection-id> -d <dataset>
```

### Permission Denied

1. Verify user has permissions to the resource (SQL database, SharePoint site, etc.)
2. Check connection status in Power Apps portal
3. Re-authenticate if needed: `pac auth clear && pac auth create --deviceCode`

### Build Fails After Adding Data Source

1. Check `power.config.json.backup` for configuration
2. Delete `src/generated/`, re-add data source, rebuild:
   ```bash
   pac code delete-data-source -a <api-id> -ds <data-source-name>
   pac code add-data-source ...
   npm run build
   ```
````
