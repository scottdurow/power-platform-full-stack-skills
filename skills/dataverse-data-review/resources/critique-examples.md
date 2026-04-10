# Critique Examples — Mapped to Review Rules

Worked examples showing how review rules apply to real data model critiques. These common patterns
appear frequently when reviewing Dataverse data models. Use them as reference for how to identify
and articulate issues.

**IMPORTANT:** Never include rule IDs in user-facing critique output. These mappings are internal reference only.

---

## Example Domain: Hardware Request System

A typical internal hardware request system with tables for Hardware, Hardware Request, Employee,
Approval Comment, Event, Attendee, and RSVP. Below are the most common issues found in this domain.

---

### Employee Table Issues

| Issue | Applicable Rules | Why It Matters |
|-------|-----------------|----------------|
| Should use System User table instead of custom Employee | R7.1, R7.4, R7.5 | Avoids duplication, sync overhead, and leverages built-in security, presence, and org chart features |
| Email should be required AND unique | R5.1, R5.2 | Employee Name is not a reliable unique key; Email provides a business-meaningful alternate key |

**Example critique bullets:**

- Use Dataverse System User instead of a custom Employee table to avoid duplication, sync overhead, and missed security features
- Employee Name is not a reliable unique key; use Employee ID as an alternate key and require a unique Email

---

### Hardware Request Table Issues

| Issue | Applicable Rules | Why It Matters |
|-------|-----------------|----------------|
| Column "Status Name" should be "Status" (redundant suffix) | R1.9 | Redundant naming adds noise without clarity |
| Request Status as lookup vs Choice needs guidance | R4.5, R4.12 | Small stable sets belong in a Choice column; simplifies UI and improves performance |
| No default status set to "Pending" | R5.10 | New requests should default to a known initial state |
| Request Date should be mandatory | R5.1 | Required for audit trails and workflow timing |
| Quantity has no minimum constraint | R5.11 | Must enforce >= 1 to prevent nonsensical zero or negative quantities |
| No record of who approved/rejected (accountability gap) | R5.13 | Status changes require tracking who acted and when |
| No Owner field for "My Requests" views | R5.6, R7.7 | User/Team ownership enables per-user filtering and security scoping |
| Request Title is not a suitable primary name | R1.8 | Use an auto-number like REQ-00001 for a meaningful, unique primary name |
| No protection against duplicates | R5.9 | Consider a composite alternate key such as (Employee, Hardware, Request Date) |

**Example critique bullets:**

- Request Status should be a Choice column instead of a lookup table to simplify the model and improve UI and performance
- Request Title is not a suitable primary name; use an auto-number like REQ-00001 and set it as an alternate key
- Hardware Request Status should default to Pending
- Request Date should be required for audit and workflow tracking
- Quantity should enforce a minimum value of 1
- Hardware Request should track who approved or rejected it with fields like Approved By and Approved Date
- Add protection against duplicates with a composite alternate key such as (Employee, Hardware, Request Date)
- Set correct ownership: Hardware Request should be User/Team owned

---

### Approval Comment Table Issues

| Issue | Applicable Rules | Why It Matters |
|-------|-----------------|----------------|
| Primary Name "Approval Comment Name" is meaningless | R1.8 | "Approval Comment 1" tells the user nothing; use auto-number like CMT-00001 |
| Column "Employee Name" is ambiguous (requester vs approver?) | R1.3, R1.4 | Rename to "Approver" or "Approving Manager" for clarity |
| No approval routing mechanism (missing Manager field) | R2.4, R5.13 | No way to determine who should approve; add a Manager field or hierarchy |
| Comment Date is optional, breaks audit trail | R5.1, R5.8 | Must be required for audit purposes |
| Lookup column named "Request Title" instead of "Hardware Request" | R1.4 | Lookup should be named after the relationship, not a field on the target table |
| No Owner field for RBAC | R5.6, R7.7 | Approval Comment should be User/Team owned |

**Example critique bullets:**

- Approval Comment Name is meaningless; use a calculated field or an auto-number like CMT-00001
- Rename Employee Name in Approval Comment to Approver or Approving Manager for clarity
- Add an approval routing mechanism such as a Manager field or hierarchy for determining approvers
- Comment Date should be required for audit purposes
- Rename the Request Title lookup to Hardware Request to match the entity relationship
- Set correct ownership: Approval Comment should be User/Team owned

---

### Hardware Table Issues

| Issue | Applicable Rules | Why It Matters |
|-------|-----------------|----------------|
| ImageUrl uses wrong data type (Multiple Lines of Text) | R4.10, R4.8 | Should use Single Line of Text with URL format, or the Image data type |
| No availability/deactivation mechanism | R4.11, R5.5 | Hardware should include an Active/Inactive indicator for catalog management |
| No human-readable Hardware Number | R5.12 | Add a Hardware Number or SKU using auto-numbering for user-friendly identification |

**Example critique bullets:**

- ImageUrl should use a Single Line of Text (URL) or the Image data type
- Hardware should include an Active/Inactive or availability indicator for catalog management
- Add a human-friendly Hardware Number or SKU using auto-numbering

---

### Event Table Issues

| Issue | Applicable Rules | Why It Matters |
|-------|-----------------|----------------|
| Separate Event Date and Event Time creates inconsistency | R3.8 | Consolidate into a single DateTime field for proper sorting and filtering |
| ImageUrl uses wrong data type | R4.10, R4.8 | Same as Hardware table — use URL format or Image type |
| No capacity management (overbooking risk) | R5.14 | Without Max Capacity and a current count, events can be overbooked |
| No event status/lifecycle | R4.11, R5.5 | Events need stages: Draft, Published, In Progress, Completed, Cancelled |
| No Owner field | R5.6, R7.7 | Event management requires per-user security scoping |

**Example critique bullets:**

- Consolidate separate Event Date and Event Time into a single DateTime field
- Add capacity management: Max Capacity field and a mechanism to track current registrations
- Events need a Status lifecycle (Draft, Published, In Progress, Completed, Cancelled)

---

### Attendee Table Issues

| Issue | Applicable Rules | Why It Matters |
|-------|-----------------|----------------|
| Consider using System User or Contact instead of custom table | R7.1, R7.2, R7.4, R7.5 | If attendees are internal users, use System User. If external, use Contact. |
| Email should be required AND unique | R5.1, R5.2 | Essential for identification and communication |
| GDPR considerations for external users | R7.10 | If attendees are external, consider consent tracking and data retention policies |

---

### RSVP Table Issues

| Issue | Applicable Rules | Why It Matters |
|-------|-----------------|----------------|
| Primary Name "RSVP Status" is confusing | R1.8 | Primary name should identify the record, not duplicate a status field |
| RSVP Status should be Choice, not Text | R4.12 | Text allows freeform entry; Choice constrains to valid values and enables reporting |
| Number of Guests has no validation | R5.11 | Must enforce >= 0 to prevent negative guest counts |
| No uniqueness constraint on (Event, Attendee) | R5.9 | Without this, the same attendee can RSVP to the same event multiple times |
| No Owner field if self-service | R5.6, R7.7 | Users need to see and manage their own RSVPs |
| No cascade delete protection defined | R5.3, R7.11 | Define what happens to RSVPs when Event or Attendee is deleted |

**Example critique bullets:**

- RSVP primary name should not be "RSVP Status"; use an auto-number or calculated field combining Event and Attendee
- RSVP Status should be a Choice column (Accepted, Declined, Tentative), not free text
- Number of Guests should enforce a minimum of 0
- Add a composite alternate key on (Event, Attendee) to prevent duplicate RSVPs
- Define cascade delete behaviors: what happens to RSVPs when the Event or Attendee is deleted?
