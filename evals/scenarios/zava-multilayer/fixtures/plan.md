# ZavaConstruction — Implementation Plan

Build path: **Hybrid (multi-layer)** · Data core: **Dataverse** · Publisher prefix: `zava`.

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

## Experience surfaces (one data core, many surfaces)

```mermaid
flowchart TB
    DV[(Dataverse zava_ core)]
    MDA[Model-driven app] --> DV
    GEN[Generative page] --> DV
    PCF[PCF severity grid] --> DV
    AGENT[Declarative agent + widget] --> DV
```

## User journey — issue triage

```mermaid
flowchart LR
    A[Copilot: triage issues] --> B[Agent grounds on zava_issue]
    B --> C[Triage widget]
    C -->|approve| D[edit_record → _save_record]
```

## Wireframes

Navigable low-fidelity HTML wireframes produced with `ui-wireframes`:

- `docs/wireframes/project-dashboard.html`
- `docs/wireframes/issue-grid.html`
- `docs/wireframes/triage-widget.html`
