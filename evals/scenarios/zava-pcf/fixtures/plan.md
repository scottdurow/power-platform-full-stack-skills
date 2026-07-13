# Zava Severity Grid — PCF Plan

Build path: **PCF component** (grid customizer) · Reuses existing `zava_issue`.

## Data (existing — ERD)

```mermaid
erDiagram
    ISSUE {
        string zava_name
        choice zava_severity
    }
```

## Behaviour

```mermaid
flowchart LR
    G[Issues grid] --> R[Cell renderer]
    R -->|Critical| Red
    R -->|High| Orange
    R -->|Medium| Yellow
    R -->|Low| Green
```

## Wireframe

Low-fidelity grid mock (`ui-wireframes`): `docs/wireframes/severity-grid.html`.
