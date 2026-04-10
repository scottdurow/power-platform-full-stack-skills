# Dataverse Data Model Review Rules

## Contents

- [1. Naming and Clarity Rules](#1-naming-and-clarity-rules)
- [2. Coverage and Domain Mapping Rules](#2-coverage-and-domain-mapping-rules)
- [3. Structural Quality and Normalization Rules](#3-structural-quality-and-normalization-rules)
- [4. Data Type and Platform Feature Rules](#4-data-type-and-platform-feature-rules)
- [5. Business Rules and Data Integrity Rules](#5-business-rules-and-data-integrity-rules)
- [6. Evolvability and Maintainability Rules](#6-evolvability-and-maintainability-rules)
- [7. Integration and Security Rules](#7-integration-and-security-rules)
- [Relationship and Referential Integrity Guidance](#relationship-and-referential-integrity-guidance)
Complete rule framework for evaluating Dataverse data models. Rules are organized into 7 domains.
Each rule includes traceability to evaluation dimensions: Coverage & Domain Fit, Structural Quality,
Business Rules & Data Integrity, Clarity & Understandability, Evolvability & Reuse, and Platform Fit & Integration.

**IMPORTANT:** Rule IDs (R1.1, R2.3, etc.) are internal references only. Never include rule IDs in critique output shown to users.

---

## 1. Naming and Clarity Rules

| Rule | Description | Evaluation Dimensions |
|------|-------------|----------------------|
| R1.1 | Use singular nouns for table logical names (e.g., `Customer`, not `Customers`) | Clarity |
| R1.2 | Avoid technical prefixes in logical names (no `tbl`, `T_`, `dbo_`) | Clarity, Evolvability |
| R1.3 | Use meaningful, business-oriented column names (e.g., `FirstName`, not `FN`) | Clarity, Coverage |
| R1.4 | Name lookup columns by their business role, not the target table (e.g., `PrimaryContact`, not `ContactId`) | Clarity, Coverage |
| R1.5 | Use consistent naming patterns for booleans (`IsActive`, `HasDiscount`) and dates (`CreatedOn`, `EffectiveFrom`) | Clarity |
| R1.6 | Avoid generic column names (`Value`, `Data`, `Info`, `Flag`) | Clarity |
| R1.7 | Use stable logical names that don't encode temporary project names or version numbers | Evolvability |
| R1.8 | Design meaningful primary name columns: use auto-number, calculated fields, or meaningful concatenations (e.g., `{Customer}-{Date}`) instead of generic patterns like "Record 1", "Record 2" | Clarity |
| R1.9 | Avoid redundant suffixes in column names (e.g., `Status` not `Status Name`, `Priority` not `Priority Value`) | Clarity |

### Naming Conventions Reference

**Tables:**

- Use singular nouns in business language: `Customer`, `Order`, `Property`, `Lease`, `InvoiceLine`
- Avoid abbreviations unclear outside the team: prefer `Customer` over `Cust`
- Plural display names are fine if organizational style, but logical names should be consistent

**Columns:**

- Use meaningful, business-oriented names: `FirstName`, `StartDate`, `AnnualRevenue`
- Consistent word order for booleans: `IsActive`, `IsPreferred`, `HasDiscount`
- Consistent word order for dates: `CreatedOn`, `EffectiveFrom`, `EffectiveTo`
- Lookup columns: name after the role, not the raw foreign table (e.g., `Customer` lookup to Account/Contact, `PrimaryContact`, `Manager`)
- Choice/option set columns: name as the concept — `Status`, `Priority`, `RiskLevel`

**Logical vs Display Names:**

- Logical names should be stable and not encode temporary project names
- Display names can be more user-friendly but should remain clear and consistent

---

## 2. Coverage and Domain Mapping Rules

| Rule | Description | Evaluation Dimensions |
|------|-------------|----------------------|
| R2.1 | Every major business concept in requirements must map to a table or have documented justification for exclusion | Coverage |
| R2.2 | Attributes should not be modeled as tables (e.g., no table for "FirstName") | Coverage, Structural Quality |
| R2.3 | Verify all stated cardinalities in requirements are reflected in relationships | Coverage, Structural Quality |
| R2.4 | Identify and address missing entities implied by business scenarios | Coverage |
| R2.5 | Ensure domain terminology in the model matches business language from requirements | Coverage, Clarity |

---

## 3. Structural Quality and Normalization Rules

| Rule | Description | Evaluation Dimensions |
|------|-------------|----------------------|
| R3.1 | Achieve at least 3rd Normal Form (3NF) unless denormalization is explicitly justified | Structural Quality |
| R3.2 | Eliminate repeating groups (no `Phone1`, `Phone2`, `Phone3` — use child table or distinct named columns like `HomePhone`, `MobilePhone`, `WorkPhone`) | Structural Quality |
| R3.3 | Establish single source of truth for each data element | Structural Quality, Business Rules |
| R3.4 | Avoid storing multi-value data in single columns (e.g., comma-separated lists) | Structural Quality |
| R3.5 | Separate distinct business concepts into separate tables (e.g., `Order` vs `Invoice`) | Structural Quality, Coverage |
| R3.6 | Use manual N:N join tables for many-to-many relationships that have additional attributes; use native N:N when the relationship has no attributes | Structural Quality |
| R3.7 | Implement appropriate primary key strategy (GUID for Dataverse system-generated) | Structural Quality, Platform Fit |
| R3.8 | Consolidate separate date and time columns into single DateTime field to prevent inconsistency and enable proper sorting/filtering | Structural Quality, Business Rules |

### Normalization Guidance

**3NF baseline:** Aim for 3rd Normal Form then selectively denormalize where justified.

Check for:

1. **Repeating groups** — Replace `Phone1`/`Phone2`/`Phone3` with a child table or clarify distinct meanings
2. **Single source of truth** — No columns that duplicate data from another table unless there's a sync mechanism (plugin, flow, calculated column). NOTE: Rollups are very rarely the solution due to delayed calculation.
3. **No multi-value data** — No comma-separated lists in text columns; use related records or N:N relationships
4. **Separate concepts** — Distinguish `Order` vs `Invoice`, `Customer` vs `Contact`, `Property` vs `Lease`; avoid "god tables"

**Acceptable denormalization:**

- Summary/rollup fields like `TotalOrderValue` when justified for reporting
- Copied fields for export or reporting, with a defined update mechanism
- Must explain what queries/reports benefit and why Dataverse calculated columns, views, or Power BI can't solve it

---

## 4. Data Type and Platform Feature Rules

| Rule | Description | Evaluation Dimensions |
|------|-------------|----------------------|
| R4.1 | Use numeric types (Whole, Decimal, Currency) for values that will be sorted, filtered, or calculated | Platform Fit |
| R4.2 | Use `Currency` type for monetary amounts, not Decimal or Text | Platform Fit, Business Rules |
| R4.3 | Use `Two Options` (boolean/YesNo) for true/false, not text like "Y/N" or "Yes/No" | Platform Fit |
| R4.4 | Use `Date Only` for business dates (birthdays, contract expiry) without time component | Platform Fit |
| R4.5 | Use Choice for small, stable value sets; use lookup tables when values have attributes or lifecycle | Platform Fit, Evolvability |
| R4.6 | Leverage calculated columns for derived data within same table | Platform Fit, Structural Quality |
| R4.7 | Leverage rollup columns for aggregations across related records (but note rollups are rarely appropriate due to delayed calculation) | Platform Fit, Structural Quality |
| R4.8 | Use File or Image columns for documents, not encoded text | Platform Fit |
| R4.9 | Reuse global choices where appropriate for consistency across tables | Platform Fit, Evolvability |
| R4.10 | Use URL data type (Single Line of Text with URL format) for web addresses, not Multiple Lines of Text | Platform Fit |
| R4.11 | Use State/Status columns (with State Transitions) for entities with controlled lifecycle, or Choice for simpler status tracking | Platform Fit, Business Rules |
| R4.12 | Prefer Choice columns over text for status/category fields to enable validation, UI indicators (colors), translations, and consistent reporting | Platform Fit, Business Rules |

### Column Data Type Guidance

| Data Pattern | Correct Type | Common Mistake |
|---|---|---|
| Postcodes / ZIP codes | Text (max 20 chars) | Whole Number (loses leading zeros, blocks alphanumeric) |
| Street addresses | Text (max 255+ chars) | Text with default 100 max (too short for international) |
| Latitude / Longitude | Decimal (5+ decimal places) | Float (precision errors in coordinate calculations) |
| Duration | Number with Duration format | Plain Whole Number (loses built-in formatting) |
| Money / Currency | Currency type | Decimal (loses formatting and exchange rate support) |
| Phone numbers | Text (max 30 chars) | Number (loses leading zeros, plus signs, parentheses) |
| Email addresses | Text (max 320 chars) with Email format | Text with insufficient length |
| Web URLs | Single Line Text with URL format | Multiple Lines of Text |

### When to Use Lookup Instead of Choice

Use a Lookup column (to a custom table) instead of a Choice when:

- Options change frequently
- The list is very long (50+ items)
- Users need to add/update options within the app at runtime
- Sorted display is required (Choice items cannot be reordered)
- Additional attributes are needed per option (description, category, etc.)

---

## 5. Business Rules and Data Integrity Rules

| Rule | Description | Evaluation Dimensions |
|------|-------------|----------------------|
| R5.1 | Make critical business fields required at the data model level | Business Rules |
| R5.2 | Define alternate keys for business-unique identifiers (e.g., `AccountNumber`, `ProductCode`) | Business Rules |
| R5.3 | Implement appropriate cascade behaviors (delete, assign, share) based on business semantics | Business Rules |
| R5.4 | Set min/max constraints and validation patterns appropriate to business rules | Business Rules |
| R5.5 | Include status/lifecycle columns (choice or state/status) where entity has distinct stages | Business Rules, Coverage |
| R5.6 | Choose appropriate ownership type (User/Team vs Organization) based on security needs | Business Rules, Platform Fit |
| R5.7 | Use Restrict delete behavior when deleting parent would cause unacceptable data loss | Business Rules |
| R5.8 | Include audit fields (Created On, Modified On, Created By, Modified By) or leverage system fields | Business Rules |
| R5.9 | Define composite alternate keys to prevent duplicate combinations (e.g., Event + Attendee, Customer + Email) | Business Rules |
| R5.10 | Set appropriate default values for required fields (e.g., Status = "Pending", Date = Today, Quantity = 1) | Business Rules |
| R5.11 | Implement range validation on numeric fields (e.g., Quantity >= 1, Capacity > 0, Guest Count >= 0) | Business Rules |
| R5.12 | Add human-readable auto-number fields for user-facing identifiers (e.g., "ORD-00001", "REQ-00123") and set as alternate keys | Business Rules, Clarity |
| R5.13 | Consider workflow/approval tracking fields when status changes require accountability (e.g., Approved By, Approved Date, Rejection Reason) | Business Rules, Coverage |
| R5.14 | Implement capacity management with rollup columns when tracking registrations/bookings (e.g., Current Attendance rollup, Max Capacity, Is Full calculated) — but note rollup delay caveats | Business Rules, Platform Fit |
| R5.15 | For tables with capacity/inventory/quota fields that are decremented or incremented during transactional operations (bookings, reservations, votes, stock), flag that client-side read-check-write patterns are unsafe. These operations MUST be enforced server-side (Custom API plugin or Power Pages Server Logic) to prevent race conditions, double-booking, and abuse on public-facing sites | Business Rules, Platform Fit |
| R5.16 | For every status/lifecycle Choice column, define an **allowed transitions map** (which states can follow which) and the **action that triggers each transition** (e.g., "Submit", "Approve", "Reject", "Cancel" — not a raw status pick). Users should never freely select any status from a dropdown unless the use case is admin override or the number of valid next-states is large. Each transition should document: (a) the action verb, (b) which roles can perform it, (c) required context (e.g., rejection reason, approval comments), and (d) any side effects (notifications, child record creation, counter updates). This map drives both UX design (action buttons, not dropdowns) and code review (enforce guards, not free-select) | Business Rules, Coverage |

---

## 6. Evolvability and Maintainability Rules

| Rule | Description | Evaluation Dimensions |
|------|-------------|----------------------|
| R6.1 | Design for extension: prefer adding new tables/columns over modifying existing structures | Evolvability |
| R6.2 | Use modular patterns that can be reused across similar entities | Evolvability |
| R6.3 | Document denormalization decisions with justification and update mechanisms | Evolvability, Structural Quality |
| R6.4 | Avoid encoding business logic solely in column names (e.g., `IsActiveAs2024`) | Evolvability, Clarity |
| R6.5 | Consider reporting and analytics requirements early to avoid costly restructuring | Evolvability, Coverage |

---

## 7. Integration and Security Rules

| Rule | Description | Evaluation Dimensions |
|------|-------------|----------------------|
| R7.1 | Use **System User** table for internal employees/users with licenses instead of custom employee tables — avoids duplication, sync overhead, and leverages built-in security | Platform Fit, Evolvability |
| R7.2 | Use **Contact** table for external people (customers, partners, portal users, event attendees) instead of custom person tables — enables built-in customer engagement features | Platform Fit, Evolvability |
| R7.3 | Use **Account** table for organizations/companies instead of custom organization tables — leverages hierarchies, territories, and CRM features | Platform Fit, Evolvability |
| R7.4 | Create custom tables only when: (a) representing non-licensed users/contractors, (b) standard tables lack required customization, or (c) data has fundamentally different semantics than people/organizations | Platform Fit, Coverage |
| R7.5 | When custom person/org tables are necessary, clearly document why standard tables were not suitable and ensure required fields (email, unique identifiers) are enforced | Platform Fit, Clarity |
| R7.6 | Identify sensitive/personal data fields and recommend field-level security review | Business Rules, Platform Fit |
| R7.7 | Ensure tables have appropriate ownership for intended security model (RBAC, row-level) | Platform Fit, Business Rules |
| R7.8 | Design with integration in mind: stable keys, appropriate alternate keys, versioning strategy | Platform Fit, Evolvability |
| R7.9 | Consider indexing strategy for frequently filtered/searched columns | Platform Fit |
| R7.10 | For external/public-facing entities, consider GDPR compliance requirements (consent tracking, data retention, right to erasure) | Business Rules, Platform Fit |
| R7.11 | Document cascade delete behaviors explicitly and ensure they align with data retention and referential integrity requirements | Business Rules |
| R7.12 | For public-facing apps (Power Pages), identify all tables where client Web API write access is granted and flag any multi-step operations (read-then-write, capacity checks, status transitions with side effects) that must be server-side to prevent race conditions and data manipulation. The Web API should only expose simple CRUD — compound operations need Custom API plugins or Power Pages Server Logic | Business Rules, Platform Fit |

---

## Relationship and Referential Integrity Guidance

### Relationship Types

- **1:N (one to many)** — Default for parent-child: `Account` → `Contact`, `Order` → `Order Line`. Check the "one" side is the parent. Set cascade behaviors appropriately.
- **N:1 (many to one)** — Represented as lookup column. Name after business role, not table name.
- **N:N (many to many)** — Use **native N:N** when no attributes on the relationship. Use a **manual N:N join table** when the relationship has extra data (e.g., `Enrollment` between `Student` and `Course` with `EnrollmentDate`, `Status`).

### Cascade Behaviors

For each relationship, check:

- **Delete behavior** — Avoid cascade deleting large hierarchies unless genuinely desired. Consider Restrict or Remove Link.
- **Assign and share behavior** — For user-owned tables, ensure children behave as expected when parent is reassigned.

### Ownership Type

- **Always default to User/Team-owned.** Organization-owned tables can never be converted to User/Team-owned later, so User/Team-owned keeps all options open
- **User/Team owned** — Enables per-user permissions, sharing, "My records" views, and record-level security
- **Organization owned** — Only when a business rule or policy requires that records must never have user ownership (e.g., system-generated reference data that is never filtered by user)
- **Cannot be changed after creation** — This is a permanent, irreversible decision
