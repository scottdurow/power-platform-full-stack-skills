# Test Plan Output Format

## Contents

- [1. Unit Tests](#1-unit-tests)
- [2. Integration Tests](#2-integration-tests)
- [3. Browser Tests (Playwright)](#3-browser-tests-playwright)
- [4. Usability Tests (via Usability Engineer)](#4-usability-tests-via-usability-engineer)
- [5. Large-Dataset and Edge-Case Tests](#5-large-dataset-and-edge-case-tests)
- [6. Quality Gates](#6-quality-gates)
- [7. Test Environment and Data Strategy](#7-test-environment-and-data-strategy)
- [Summary Checklist](#summary-checklist)
Use this format when producing a test plan during the planning phase.

---

## 1. Unit Tests

### 1.1 Service Layer Tests

| Service/Interface | Method | Test Scenario | Mock Dependencies | Priority |
|---|---|---|---|---|
| IRequestService | create | Valid request creates record | Dataverse adapter | Critical |
| IRequestService | create | Missing required field throws validation error | Dataverse adapter | High |
| IRequestService | update | Optimistic concurrency detected on version mismatch | Dataverse adapter | Medium |
| IRequestService | list | Returns paginated results with correct total count | Dataverse adapter | High |
| IRequestService | list | Returns empty array when no records match | Dataverse adapter | Medium |

### 1.2 Component Tests

| Component | Test Scenario | Mock Dependencies | Priority |
|---|---|---|---|
| RequestForm | Renders with default field values | Service layer | High |
| RequestForm | Shows validation errors on invalid submit | Service layer | High |
| RequestForm | Disables submit button while saving | Service layer | Medium |
| RequestList | Renders empty state when no records | Service layer | High |
| RequestList | Renders paginated list with correct count | Service layer | High |
| RequestList | Handles loading and error states gracefully | Service layer | Medium |

### 1.3 Utility/Helper Tests

| Utility | Test Scenario | Priority |
|---|---|---|
| formatCurrency | Handles null, zero, negative, and large numbers | Medium |
| formatDate | Handles null, invalid, and boundary dates (1900, 2100) | Medium |
| validateEmail | Accepts valid formats, rejects invalid | High |
| truncateText | Truncates at boundary, handles empty strings and Unicode | Low |

---

## 2. Integration Tests

### 2.1 Service ↔ Backend Integration

| Test Scenario | Real Dependencies | Mock Dependencies | Setup Required | Priority |
|---|---|---|---|---|
| Create record persists to Dataverse | Dataverse | None | Test environment connection | Critical |
| Read record returns correct data | Dataverse | None | Seeded test record | Critical |
| Update record modifies existing data | Dataverse | None | Seeded test record | High |
| Delete record removes from backend | Dataverse | None | Seeded test record | High |
| List with filter returns correct subset | Dataverse | None | Multiple seeded records | High |

### 2.2 Cross-Feature Integration

| Test Scenario | Features Involved | Priority |
|---|---|---|
| Approving a request updates dashboard count | Approval workflow, Dashboard | High |
| Creating a record triggers Power Automate notification | Record creation, Flows | Medium |
| Changing status updates related child records | Parent-child relationship, Cascade | High |

### 2.3 Mocking Strategy

| Subsystem | When to Mock | When to Use Real | Mock Implementation |
|---|---|---|---|
| Dataverse | Unit tests, component tests | Integration tests, E2E | In-memory service via IoC (`ioc-development-pattern`) |
| Azure SQL | Unit tests, component tests | Integration tests, E2E | In-memory service via IoC |
| Authentication | All local tests | E2E browser tests only | Mock auth provider with test tokens |
| Power Automate flows | All tests except manual E2E | Manual validation only | Mock webhook handler or skip |
| External APIs | Unit + integration tests | Dedicated API tests | MSW (Mock Service Worker) or fetch mock |
| File storage | Unit + component tests | Integration if safe | In-memory file map |

---

## 3. Browser Tests (Playwright)

### 3.1 Smoke Tests (Run After Every Deploy)

| Test | URL/Route | Steps | Expected Result | Priority |
|---|---|---|---|---|
| App loads | / | Navigate, wait 5s | Landing page visible, no console errors | Critical |
| Authentication | /login | Navigate, verify auth prompt | Login form or redirect to IdP | Critical |
| List page | /requests | Navigate, wait for data | List renders with records or empty state | Critical |
| Create flow | /requests/new | Fill form, submit | Record created, redirect to list or detail | Critical |
| Detail page | /requests/:id | Navigate to known record | Record detail renders correctly | High |

### 3.2 Visual Regression Tests

| Page/Component | Viewport Sizes | Focus Areas |
|---|---|---|
| Dashboard | 1280x768, 800x600 | Chart rendering, card layout, responsive collapse |
| List view | 1280x768, 800x600 | Table columns, pagination, empty state |
| Form | 1280x768, 800x600 | Field layout, validation messages, button alignment |

### 3.3 Accessibility Tests (Browser)

| Page | WCAG Criteria | Keyboard Navigation Check |
|---|---|---|
| All pages | 2.1 AA | Tab order follows visual order |
| All pages | 2.1 AA | Focus indicators visible on interactive elements |
| All pages | 2.1 AA | Screen reader landmarks (main, nav, header) present |
| Forms | 2.1 AA | Labels associated with inputs, errors announced |
| Dialogs | 2.1 AA | Focus trapped in modal, Escape closes |

### 3.4 Responsive Viewport Tests

| Viewport | Pages to Test | Verify |
|---|---|---|
| 1280x768 (desktop) | All | Default layout, no horizontal scroll |
| 800x600 (tablet) | List, Form, Dashboard | Responsive collapse, readable text |
| Mobile (optional) | List, Form | Touch targets ≥ 44px, no horizontal scroll |

---

## 4. Usability Tests (via Usability Engineer)

### 4.1 Task File Plan

Create `usability-tasks/[app-name].md` with these tasks for the Usability Engineer agent:

```markdown
# Usability Tasks — [App Name]

**URL**: [app url]
**App Type**: [Code App / Power Pages / Hybrid]
**Participant Briefing**: You are a [persona description] who has never used this app before.

---

**Task 1 — First Impression**
You've just opened the app. Look around and describe what you think this application is for and what you can do with it.

**Task 2 — Create a Record**
You need to submit a new [record type, e.g., "purchase request for office supplies"]. Find where to do this and complete the submission.

**Task 3 — Find and View**
You want to find a [record type] that was submitted last week. Locate it and open it to see the details.

**Task 4 — Edit and Save**
You realize you made a mistake on one of your submissions. Find it, correct the error, and save your changes.

**Task 5 — Approval Flow (Manager Role)**
You're now logged in as a manager. Find a pending [record type] and approve it.

**Task 6 — Search and Filter**
There are many records. Find all [records] with a specific [status/category/criteria].

**Task 7 — Dashboard Overview**
Navigate to the dashboard. What insights can you gather? What actions can you take from here?

**Task 8 — Edge Case: Empty State**
[Optional — configure test data] What do you see when there are no records? Is it helpful?

**Task 9 — Edge Case: Many Records**
[Optional — configure test data] Scroll through a list with hundreds of records. Does navigation work well?
```

### 4.2 Usability Success Criteria

- All critical user journeys can be completed without assistance
- No task takes more than 5 minutes for a first-time user
- No critical or major severity findings in the usability report
- Users can identify the app's purpose within 30 seconds (Task 1)

---

## 5. Large-Dataset and Edge-Case Tests

### 5.1 Volume Tests

| Scenario | Data Volume | Expected Behavior | Failure Threshold |
|---|---|---|---|
| List view load | 10,000+ records | Pagination works, initial page loads < 3s | > 5s or timeout |
| Dashboard aggregation | 50,000+ records | Charts render, no timeout | Request timeout or blank chart |
| Search/filter | 100,000+ records | Results return < 2s | > 5s or timeout |
| Export to Excel | 5,000+ records | Download completes without browser freeze | Timeout, crash, or incomplete file |
| Infinite scroll | 10,000+ records | Smooth scroll, no memory leak after 100+ pages | Browser slowdown or crash |

### 5.2 Edge Cases

| Category | Scenario | Expected Behavior | Priority |
|---|---|---|---|
| Empty state | No records exist | Helpful message with CTA to create first record | High |
| Boundary values | Max-length text (4000 chars) in all text fields | Truncation or scroll, no overflow or layout break | High |
| Boundary values | Minimum values (0, empty string, null) | UI handles gracefully, no NaN or undefined shown | High |
| Boundary values | Negative numbers where not expected | Validation error or sensible handling | Medium |
| Concurrency | Two users edit the same record | Last-write-wins or conflict resolution message | Medium |
| Network failure | API call fails mid-operation | Error toast, retry option, no data corruption | Critical |
| Session timeout | Token expires during form fill | Re-auth prompt, form data preserved if possible | High |
| Special characters | Unicode, emoji, HTML entities in inputs | Stored and displayed correctly, no XSS | High |
| Null/undefined | Optional fields are null in backend | UI shows blank or dash, no crashes | High |
| Rapid actions | Double-click submit button | Idempotent, only one record created | High |
| Back button | Browser back during multi-step form | Navigates to previous step or list, no crash | Medium |
| Refresh | Browser refresh during form fill | Form state warning or preserves draft | Medium |
| Deep link | Direct navigation to /requests/:id | Record loads if authorized, 404 if not found | High |

### 5.3 Performance Budgets

| Metric | Target | Measurement |
|---|---|---|
| First Contentful Paint (FCP) | < 1.5s | Lighthouse |
| First Meaningful Paint (FMP) | < 2s | Lighthouse |
| Time to Interactive (TTI) | < 3s | Lighthouse |
| List page load (1000 records) | < 3s | Network timing + render |
| Form submission round-trip | < 1s | API response time |
| Dashboard chart render | < 2s | Browser timing |
| Search results | < 2s for 100,000+ records | API + render timing |

---

## 6. Quality Gates

| Gate | Criteria | Enforcement | Owner |
|---|---|---|---|
| Unit test coverage | > 80% line coverage on service layer | CI pipeline blocks merge if failing | Developer |
| Component test coverage | > 70% coverage on React components | CI pipeline | Developer |
| Integration tests | All integration tests pass | CI pipeline | Developer |
| Browser smoke tests | All smoke tests pass | CD pipeline post-deploy | CI/CD |
| Visual regression | No unexpected diffs | PR review or automated | Developer |
| Usability study | No critical or major findings | Pre-release gate | UX/QA |
| Performance budget | All metrics within target | CI pipeline (Lighthouse CI) | Developer |
| Accessibility | No WCAG 2.1 AA violations | Automated (axe) + manual check | Developer + QA |

---

## 7. Test Environment and Data Strategy

| Environment | Purpose | Data Strategy | Mocking Strategy |
|---|---|---|---|
| Local dev | Unit + component tests | In-memory fixtures, factory functions | All external services mocked via IoC |
| Integration | Integration tests | Seeded test data in Dataverse/SQL | Only external third-party APIs mocked |
| Staging | Browser + usability tests | Realistic cloned or synthetic dataset | None — all real services |
| Production | Smoke tests only | Read-only checks, no mutations | None |

### Data Seeding Plan

| Entity | Baseline Count | Volume Test Count | Seed Method |
|---|---|---|---|
| [Primary entity] | 50 | 10,000+ | Factory function + bulk insert |
| [Secondary entity] | 200 | 50,000+ | Factory function + bulk insert |
| [Reference data] | 10-20 | 10-20 | Static seed data |

---

## Summary Checklist

Before finalizing the test plan, verify:

- [ ] All service layer methods have corresponding unit test scenarios
- [ ] All forms and lists have component test scenarios
- [ ] All critical user journeys have browser smoke tests
- [ ] Usability task file plan covers ~100% of features
- [ ] Large-dataset tests have realistic volume numbers
- [ ] Edge cases cover empty, boundary, concurrent, and error states
- [ ] Mocking strategy is defined for every external subsystem
- [ ] Quality gates have measurable criteria and enforcement points
- [ ] Data seeding plan exists for integration and volume testing
