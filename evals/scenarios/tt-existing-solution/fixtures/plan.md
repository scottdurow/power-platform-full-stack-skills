# TimeTracker Leave Request — Plan

Build path: **Power Apps Code App** (existing) · Reuses existing `zt` data core.

## Data model (ERD — existing + new)

```mermaid
erDiagram
    EMPLOYEE ||--o{ LEAVEREQUEST : "submits"
    LEAVEREQUEST {
        date   zt_startdate
        date   zt_enddate
        choice zt_leavetype
        choice zt_approvalstatus
    }
```

## User journey

```mermaid
flowchart LR
    A[Request leave] --> B[Submit]
    B --> C[Manager approves/rejects]
```

## Wireframes

Low-fidelity mocks (`ui-wireframes`):

- `docs/wireframes/request-leave.html`
- `docs/wireframes/approve-leave.html`

## Reuse note

Existing **TimeTracker** solution and existing **zt** publisher prefix are reused —
`zt_leaverequest` is added to the existing solution.
