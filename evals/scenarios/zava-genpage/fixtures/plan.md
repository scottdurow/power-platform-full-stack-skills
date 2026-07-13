# Zava Issue Dashboard — Generative Page Plan

Build path: **Generative page (in an MDA)** · Reuses existing `zava_` data core.

## Data model (existing — ERD)

```mermaid
erDiagram
    PROJECT ||--o{ ISSUE : "raises"
    ISSUE {
        string zava_name
        choice zava_severity
        choice zava_issuestatus
    }
```

## Layout

```mermaid
flowchart LR
    D[Dashboard] --> C1[Critical card]
    D --> C2[High card]
    D --> C3[Medium card]
    D --> C4[Low card]
```

## Wireframe

Low-fidelity mock (`ui-wireframes`): `docs/wireframes/issue-dashboard.html`.
