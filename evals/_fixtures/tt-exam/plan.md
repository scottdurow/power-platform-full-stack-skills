# TimeTracker — Implementation Plan

Build path: **Power Apps Code App** · Data core: **Dataverse** · Publisher prefix: `zt`.

## Data model (ERD)

```mermaid
erDiagram
    PROJECT ||--o{ TIMEENTRY : "logged against"
    TIMESHEET ||--o{ TIMEENTRY : "groups"
    PROJECT {
        string zt_name
        string zt_code
        choice  zt_status
    }
    TIMEENTRY {
        datetime zt_date
        decimal  zt_hours
        string   zt_notes
    }
    TIMESHEET {
        date   zt_weekstart
        choice zt_approvalstatus
    }
```

## User journeys

```mermaid
flowchart LR
    A[Log time] --> B[Weekly timesheet]
    B --> C{Submit}
    C -->|yes| D[Manager review]
    D -->|approve| E[Approved]
    D -->|reject| A
```

## Wireframes

Low-fidelity, navigable HTML wireframes were produced with the `ui-wireframes`
skill and reviewed with the user:

- `docs/wireframes/timesheet-grid.html`
- `docs/wireframes/manager-approvals.html`

## Navigation map

```mermaid
flowchart TD
    Home --> Timesheet
    Home --> Approvals
    Timesheet --> EntryDialog
```

## Screens

| Screen | Route | Reads/Writes |
|---|---|---|
| Timesheet | `/timesheet` | `zt_timeentry`, `zt_timesheet` |
| Approvals | `/approvals` | `zt_timesheet` |
