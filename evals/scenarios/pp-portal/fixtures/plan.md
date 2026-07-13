# Contoso Partner Portal — Implementation Plan

Build path: **Power Pages code site** · Data core: **Dataverse** · Publisher prefix: `zava`.

## Data model (ERD)

```mermaid
erDiagram
    CONTACT ||--o{ PROJECT : "owns"
    PROJECT ||--o{ SUPPORTREQUEST : "raises"
    PROJECT {
        string zava_name
        choice zava_status
    }
    SUPPORTREQUEST {
        string zava_subject
        choice zava_priority
    }
```

## User journey

```mermaid
flowchart LR
    A[Sign in] --> B[My Projects]
    B --> C[Project detail]
    C --> D[Submit support request]
```

## Access control

```mermaid
flowchart TD
    R[Web role: Authenticated Partner] --> TP[Table permissions]
    TP -->|Contact scope| P[zava_project]
    TP -->|Contact scope| S[zava_supportrequest]
```

## Wireframes

Navigable low-fidelity HTML wireframes (`ui-wireframes`):

- `docs/wireframes/sign-in.html`
- `docs/wireframes/my-projects.html`
- `docs/wireframes/submit-request.html`

## Routes

| Route | Page | Auth |
|---|---|---|
| `/` | Sign in | anonymous |
| `/projects` | My Projects | partner |
| `/projects/:id` | Project detail | partner |
