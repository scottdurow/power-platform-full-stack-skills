# FieldOps — Implementation Plan

Build path: **Power Apps Code App** · Data core: **Azure SQL** · Solution: `FieldOps`.

## Data model (ERD — Azure SQL)

```mermaid
erDiagram
    WORKORDER ||--o{ WORKORDERPART : "uses"
    PART ||--o{ WORKORDERPART : "consumed in"
    WORKORDER {
        int    WorkOrderId
        string Title
        string Status
    }
    PART {
        int    PartId
        string Sku
        decimal UnitCost
    }
```

## Azure SQL data contract

Access is via the `shared_sql` connector and **stored procedures** (no ad-hoc
SQL from the client):

| Operation | Stored procedure |
|---|---|
| List work orders | `usp_WorkOrders_ForTechnician` |
| Log part used | `usp_WorkOrderPart_Insert` |

## User journeys

```mermaid
flowchart LR
    A[My work orders] --> B[Work order detail]
    B --> C[Log part used]
```

## Wireframes

Low-fidelity HTML wireframes (`ui-wireframes`):

- `docs/wireframes/work-orders.html`
- `docs/wireframes/log-part.html`
