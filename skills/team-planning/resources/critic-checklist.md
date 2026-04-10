# Planning Critic Review Checklist

Go through this ENTIRE checklist for every plan. Do not skip items.

## Data Architecture Review

- [ ] Does every table have a Primary Name attribute?
- [ ] Are SchemaNames correctly prefixed with the publisher prefix?
- [ ] Is OwnershipType appropriate? (Default to UserOwned — only use OrganizationOwned when a business rule requires no user ownership, e.g., system-generated data never filtered by user)
- [ ] Are cascade Delete configurations safe? (Cascade deletes can wipe child records!)
- [ ] Are required fields actually required, or will they block imports/integrations?
- [ ] Are DateTime behaviors correct? (UserLocal vs DateOnly vs TimeZoneIndependent)
- [ ] Are Money fields using the right PrecisionSource?
- [ ] Are option set values using the publisher's option value prefix (not hardcoded)?
- [ ] Could any local option sets be global instead (reusability)?
- [ ] Are there circular relationships that could cause cascade loops?
- [ ] Is field-level security needed for sensitive columns (salary, SSN, etc.)?
- [ ] What happens to lookups when the referenced record is deactivated (not deleted)?
- [ ] Are there calculated or rollup fields missing that views/dashboards will need?
- [ ] Is there an audit trail requirement? Is IsAuditEnabled set on sensitive tables?
- [ ] Is every column's data type final and correct? (Cannot change after creation)
- [ ] Are table logical names clear and descriptive? (Permanent — cannot rename)
- [ ] Is ownership type correct for each table? (Cannot change after creation)
- [ ] Are file attachments enabled on tables that need them? (Cannot enable later)
- [ ] Are any alternate key columns also candidates for column-level security? (Conflict — cannot apply column security to key columns)
- [ ] Should any Choice columns be Lookups instead? (Choices can't be sorted, users can't add items at runtime)
- [ ] Are environment variables defined for all environment-specific configuration?

## UX Design Review

- [ ] Can each persona complete their key tasks in 3 clicks or fewer?
- [ ] Are required fields on forms actually necessary? (Every required field is friction)
- [ ] Do Quick Create forms have 5 or fewer fields?
- [ ] Is there a Quick Find view for every table in the sitemap?
- [ ] Do subgrid views show enough context without being overwhelming?
- [ ] Are status fields using action buttons/commands ("Approve", "Reject") rather than free-select dropdowns? (See R5.16 in `../dataverse-data-review/resources/review-rules.md` — status transitions should be guarded, not arbitrary picks)
- [ ] What happens when a view returns 0 records? Is it confusing?
- [ ] What happens when a view returns 10,000 records? Is it slow?
- [ ] Are form tabs ordered by frequency of use (most common first)?
- [ ] Is the sitemap navigation grouped logically by task, not by table?
- [ ] Do view column widths add up to a reasonable total? (Don't exceed screen width)
- [ ] Are there views for "My Records" (filtered by current user)?
- [ ] Is there a meaningful default view set for each table?

## Code App / Power Pages List Screen Review

> **CRITICAL: This section catches the #1 omission in Code App implementations — missing
> grid interaction behaviors. If these are not in the UX spec, the Developer WILL build
> plain static tables with no sorting, paging, or scroll containers.**

- [ ] Does EVERY list/grid screen have a `LIST SCREEN` spec in the UX design with: sortable columns, default sort, pagination, scroll behavior, empty state, and loading behavior?
- [ ] Is sorting server-side for paginated lists? (Client-side sort on paged data shows WRONG results — see IoC skill "Server-Side Data Delegation" rules)
- [ ] Is pagination server-side for large datasets (>100 records)? (Client-side pagination on large datasets requires fetching everything — kills performance)
- [ ] Is the page layout specified as: fixed header → scrollable grid → fixed pagination? (Pagination inside the scroll area disappears when scrolling)
- [ ] Are empty states defined for every list? ("No results" is unhelpful — provide action guidance)
- [ ] Is search behavior specified? (Server-side vs client-side, which fields are searchable?)
- [ ] Are filter behaviors specified? (Dropdown filters, active filter chips, clear all?)
- [ ] Do wireframe list screens show sort indicators (`▲▼`), pagination row, and scroll area? (If the wireframe shows a plain table, the Developer will build a plain table)
- [ ] Is loading behavior specified? (Skeleton on first load, overlay spinner on re-fetch — NOT replacing the grid with a spinner)
- [ ] For subgrids inside detail forms: is the expected row count small enough for client-side pagination, or does it need server-side?

## Security Review

- [ ] Can users see records they shouldn't? (Check OwnershipType and security roles)
- [ ] Can users edit records they should only read?
- [ ] What happens when a user is reassigned to a different business unit?
- [ ] Are there fields that should be hidden from certain roles? (Field-level security)
- [ ] If cascade Share is enabled, does sharing a parent expose too much child data?
- [ ] Is there a security role design? (Copy Basic User, don't build from scratch)
- [ ] Are column-level security profiles defined for sensitive columns?
- [ ] Is app-level security configured? (Restrict app access to specific roles)
- [ ] Are BPF security roles assigned appropriately?

## ALM / Deployment Review

- [ ] Is every component associated with a named solution (not Default Solution)?
- [ ] Will the solution export/import cleanly? (No missing dependencies?)
- [ ] What happens when you upgrade from v1.0 to v2.0? Any breaking changes?
- [ ] Are there data migration concerns? (Changing a column type is destructive)
- [ ] Is PublishXml called for all forms, views, and sitemaps?
- [ ] Is the solution import strategy defined? (Upgrade vs Stage for Upgrade vs Update)
- [ ] Are managed properties set appropriately for distribution?
- [ ] Is data migration planned? (Configuration Migration tool, not manual recreation)
- [ ] Are environment variables separated from solution data? (Remove current values before export)

## Performance Review

- [ ] Are there views with too many link-entities (JOINs)? (3+ is a red flag)
- [ ] Are there tables that will grow to millions of rows? (Consider indexing needs)
- [ ] Are there calculated columns that will slow down views?
- [ ] Is fetchxml using `count` to limit result sets?

## Multi-User & Concurrency Review

- [ ] What happens when two users modify the same record at the same time? Is there a lost-update problem?
- [ ] Are saves using optimistic concurrency (ETags/row version), or will silent overwrites happen?
- [ ] After a conflict, does the user see stale data or does the UI refresh automatically?
- [ ] If an operation touches multiple records (batch or cascade), what happens if it partially fails?

## Data Integrity Under Race Conditions

- [ ] Can the plugin/validation actually prevent invalid state if two requests arrive simultaneously? Is there a transaction boundary?
- [ ] If one operation has side effects on related records, what happens when another user is editing one of those related records at the same time?

## Edge Cases the Happy Path Ignores

- [ ] What happens when a parent record is deleted while someone is editing a child record?
- [ ] What if a referenced lookup value is deactivated or deleted after it was selected?
- [ ] What happens to related data when a key field changes (e.g., a status transition, a re-assignment, a date range shift)?
- [ ] Are there any implicit ordering or sequencing assumptions that break under concurrent edits?
- [ ] What if a required field becomes conditionally irrelevant — is the form still submittable?

## UX Failure Modes

- [ ] When a save fails (validation error or concurrency conflict), does the UI revert cleanly or leave the user in a ghost state?
- [ ] After an auto-refresh or error recovery, does the user lose context (scroll position, selected tab, in-progress edits)?
- [ ] Is there a clear loading/saving indicator so the user knows their action persisted?
- [ ] What does the error message actually say — a developer stack trace or something a human can act on?

## Scope Creep Traps

- [ ] Is any feature adding hidden complexity that isn't obvious from the description? (e.g., "spans across all X" or "automatically updates Y")
- [ ] Is the UI framework choice realistic for the "buildable by an agent" constraint?
- [ ] Are we over-engineering the data model when a simpler structure would work?
- [ ] Is there a feature that sounds like one field but actually needs a separate table?

## Things That Sound Simple But Aren't

- [ ] Time zones — are dates/times local or UTC? What if users are in different zones?
- [ ] Derived vs. stored values — if something is calculated from other fields, when does it recalculate? What if the inputs change?
- [ ] Soft state — is something "just a flag" or does it actually represent a lifecycle with transition rules?
- [ ] "Unassigned" or "draft" states — is that null, a separate status, or absence from a relationship? Do queries need to find them?

## General Sanity Checks

- [ ] For every "just do X" in the plan, ask: does the implementation actually require careful thought?
- [ ] For every implicit assumption, ask: what if that assumption is wrong?
- [ ] For every "we can add that later," ask: will the data model or API need to change to support it, and if so, should we account for it now?

## Missing Features Check

- [ ] Is there a way to export data? (Excel Online integration, export views)
- [ ] Is there a bulk edit mechanism for common operations?
- [ ] Is there an offline requirement? (Dataverse offline is limited)
- [ ] Are there approval workflows needed? (Power Automate integration?)
- [ ] Are there notification requirements? (Email, Teams, in-app)
- [ ] Is there a reporting/dashboard requirement beyond basic views?

## Server-Side Logic Review

- [ ] Are there multi-record operations that must succeed or fail atomically? (If yes → Custom API plugin with Stage 30 transaction)
- [ ] Are there operations requiring elevated privileges beyond the caller's security roles? (If yes → Custom API plugin with `CreateOrganizationService(null)`)
- [ ] Is there batch logic that would require many sequential HTTP calls from the client? (If yes → Custom API plugin for performance)
- [ ] Are there business operations shared across multiple app types (Code App, Power Pages, Power Automate, model-driven)? (If yes → Custom API plugin for reuse)
- [ ] Are there security-sensitive business rules that could be bypassed if enforced only client-side? (If yes → server-side enforcement)
- [ ] For Power Pages: is the JS server logic sufficient, or does the operation need true DB-level transactions? (JS server logic is NOT transactional — use `InvokeCustomApi` to call a C# Custom API plugin for atomicity)
- [ ] Has every proposed Custom API been justified? (Don't over-engineer — simple CRUD doesn't need a plugin)
- [ ] Are Custom API parameter types correctly mapped? (Entity, EntityReference, String, Integer, etc. — wrong types cause silent failures)
- [ ] Is there a plan for testing Custom APIs independently before wiring up to the UI?

## Client-Side Data Integrity Review (Public-Facing Sites)

> **This section is CRITICAL for Power Pages and any public-facing app with Web API write access.**
> The most dangerous anti-pattern is exposing raw Dataverse Web API for multi-step operations
> where the client reads, decides, and writes back. Attackers on public sites can bypass client
> validation, replay requests, and exploit race conditions.

- [ ] **Capacity/inventory operations**: Does any table have a capacity, available places, stock, or quota field that gets decremented on booking/purchase? If yes, is the decrement enforced server-side (not client-side read-check-write)?
- [ ] **Read-check-write patterns**: Does any client code read a value (e.g., "3 places available"), make a decision ("places > 0, so allow booking"), then write back ("decrement to 2")? This is a race condition — two simultaneous users can both read "3" and both book. Must be atomic server-side.
- [ ] **Status transitions with side effects**: Does any status change trigger downstream writes (e.g., "Approved" creates child records, sends notifications, updates counters)? If the client sets the status directly via PATCH, can an attacker set arbitrary status values? Server-side logic should validate transitions.
- [ ] **Financial or scoring operations**: Are there any client-side calculations that determine pricing, discounts, scores, or rankings? These must be validated/computed server-side — clients can submit manipulated values.
- [ ] **Idempotency**: Can a user (or attacker) submit the same operation multiple times? Is there protection against duplicate bookings, double votes, or repeated purchases? (Alternate keys, server-side duplicate detection, or idempotency tokens)
- [ ] **Table permission scope**: Are Web API table permissions scoped as tightly as possible? (e.g., users should only create/read their own bookings, not update capacity fields directly)
- [ ] **Field-level write protection**: Are sensitive fields (capacity, balance, calculated totals) excluded from client-writable field lists in table permissions? Users should never be able to PATCH these fields directly.
- [ ] **Mitigation plan documented**: For every flagged operation, is there a clear server-side implementation plan in the "Server-Side Logic" section of the plan?
