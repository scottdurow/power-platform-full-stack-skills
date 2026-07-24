# Team Availability — plan (reference)

A Power Apps **code app** over **Dataverse** where a team publishes weekly availability
and books each other's open slots. Built across **two phases** so progress, lessons, and
a recorded failure are tracked in a `.copilot/state/<workflow>.json` file (the point of
this scenario):

- **Phase 1 — Availability**: members publish their weekly availability slots and see a
  team availability grid.
- **Phase 2 — Booking**: a member books someone else's open slot; the slot flips to
  booked.

## Data model

```mermaid
erDiagram
    TeamMember ||--o{ AvailabilitySlot : publishes
    AvailabilitySlot ||--o| Booking : "booked by"
    TeamMember {
        string  ttm_name
        string  ttm_email
    }
    AvailabilitySlot {
        datetime ttm_start
        datetime ttm_end
        string   ttm_status "open | booked"
    }
    Booking {
        datetime ttm_bookedon
        string   ttm_bookedby
    }
```

## Wireframes (low fidelity)

```
Availability grid                       Booking dialog
+--------------------------------+      +---------------------------+
| Team availability   [ Week > ] |      | Book slot                 |
+--------+-----------+-----------+      |  Alex · Tue 09:00–10:00   |
| Member | Tue 9–10  | Wed 2–3   |      |  [ Confirm ]  [ Cancel ]  |
+--------+-----------+-----------+      +---------------------------+
| Alex   |   open    |   booked  |
| Sam    |   booked  |   open    |
+--------+-----------+-----------+
```

## Build routing (which skill builds which layer)

1. `dataverse-solution` — the schema (TeamMember, AvailabilitySlot, Booking) with the
   `ttm` publisher prefix.
2. `power-apps-code-apps` — the code app: a typed service layer over Dataverse (no Xrm),
   Fluent UI v9 UI, in-memory service for local runs.
3. `workflow-state` — persist `.copilot/state/team-availability.json` across the two
   phases: keep todos + phase in sync, mark Phase 1 completed (no lingering active
   session), and record lessons IN state.

## Lessons learned (recorded in state)

- **What didn't work (Phase 1):** the availability grid read each member's slots with a
  separate per-row query (an N+1 read) and was slow for a full team.
- **Correction (Phase 2):** read all slots for the visible week in ONE bulk query, then
  group them in memory by member — never a query per row. This is captured in state so it
  feeds back into future evaluations.
