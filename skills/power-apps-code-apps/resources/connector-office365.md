# Office 365 Outlook Connector — Code Apps

Guide for connecting Power Apps Code Apps to Office 365 Outlook via the `office365` connector.

> **API ID:** `office365`
> **Connector type:** Nontabular

---

## Add Connector

```bash
pac code add-data-source -a office365 -c <connection-id>
```

---

## Method Reference

### Calendar Operations

| Method | Purpose | Key Parameters |
|---|---|---|
| `GetEventsCalendarViewV2` | Get events in a date range | `calendarId`, `startDateTimeOffset`, `endDateTimeOffset` |
| `V3CalendarPostItem` | Create a calendar event | `table` (calendar ID), `item` (CalendarEventHtmlClient) |
| `CalendarDeleteItem` | Delete an event | `table` (calendar ID), `id` (event ID) |
| `CalendarPatchItem` | Update an event | `table`, `id`, `item` |
| `V2CalendarGetTables` | List available calendars | (none) |

### Email Operations

| Method | Purpose | Key Parameters |
|---|---|---|
| `SendEmailV2` | Send an email | `emailMessage` (body, to, subject, etc.) |
| `GetEmails` | Get inbox emails | `folderPath`, `fetchOnlyUnread`, `top` |
| `GetEmail` | Get single email | `messageId` |
| `MarkAsRead` | Mark email as read | `messageId` |
| `ReplyToV3` | Reply to an email | `messageId`, `body` |
| `Flag` / `Unflag` | Flag/unflag email | `messageId` |

### Contact Operations

| Method | Purpose |
|---|---|
| `GetContactFolders` | List contact folders |
| `ContactGetTables` | List contact tables |

---

## Key Types

| Type | Purpose |
|---|---|
| `CalendarEventClientReceiveStringEnums` | Read model — has `Subject`, `Start`, `End`, `Id`, `ShowAs`, `IsAllDay`, `Organizer` |
| `CalendarEventHtmlClient` | Write model — requires `Subject`, `Start`, `End`; optional `Body`, `ShowAs`, `Importance`, `Reminder` |
| `EntityListResponse_CalendarEventClientReceiveStringEnums` | Response wrapper — access events via `.value` |

---

## Code Examples

### Get Events for a Date Range

```typescript
import { Office365OutlookService } from "../generated/services/Office365OutlookService";

const result = await Office365OutlookService.GetEventsCalendarViewV2(
  "Calendar", // calendarId — "Calendar" for default
  startDate.toISOString(),
  endDate.toISOString()
);
const events = result.data?.value || [];
```

### Create a Calendar Event

```typescript
await Office365OutlookService.V3CalendarPostItem("Calendar", {
  Subject: "Focus Time",
  Start: "2025-06-15T10:00:00", // ISO 8601 format
  End: "2025-06-15T11:00:00",
  ShowAs: "Busy",
  Importance: "Normal",
  IsAllDay: false,
  Body: "<p>Blocked for focus work</p>",
  Reminder: 5
});
```

### Delete a Calendar Event

```typescript
await Office365OutlookService.CalendarDeleteItem("Calendar", eventId);
```

### Send an Email

```typescript
await Office365OutlookService.SendEmailV2({
  To: "<recipient-address>",
  Subject: "Subject line",
  Body: "<p>HTML email body</p>",
  Importance: "Normal"
});
```

### Response Pattern

```typescript
const result = await Office365OutlookService.GetEventsCalendarViewV2(...);
if (result.success) {
  const events = result.data?.value || [];
} else {
  console.error("Failed:", result.error);
}
```

---

## Navigating the Generated Service

The generated `Office365OutlookService.ts` is large. Use targeted searches:

```bash
grep -n "async \w\+" src/generated/services/Office365OutlookService.ts
grep -n -A 30 "interface CalendarEventHtmlClient" src/generated/models/Office365OutlookModel.ts
```
