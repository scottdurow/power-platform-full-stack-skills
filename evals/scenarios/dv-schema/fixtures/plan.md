# Zava Data Core — Data Model Plan

Build path: **Dataverse schema only** · Publisher prefix: `zava` · Solution: `ZavaDataCore`.

## Data model (ERD)

```mermaid
erDiagram
    PROJECT ||--o{ ISSUE : "raises"
    PROJECT {
        string zava_name
        string zava_projectcode
        choice zava_status
    }
    ISSUE {
        string zava_name
        choice zava_severity
        choice zava_issuestatus
    }
```

## Choice columns

| Column | Values |
|---|---|
| `zava_severity` | Critical, High, Medium, Low |
| `zava_issuestatus` | New, Active, Resolved |

## Review (dataverse-data-review)

The model was reviewed against the data-model rules: singular table names,
prefixed logical names, a primary name column per table, and a proper lookup
(no polymorphic sprawl).
