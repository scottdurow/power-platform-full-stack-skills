# Technical Decision Template

Use this template for Mode 2 (Technical Decision Review) output.

---

## [Decision Title] — Technical Analysis & Recommendations

**Date:** [ISO 8601 date]  
**Task Type:** [architecture_decision | security_audit | feature_design | refactoring_plan | deployment_strategy]  
**Scope:** [Files, components, or systems analyzed]

### 1. Executive Summary

[2-3 paragraphs summarizing the decision, recommendation, and key trade-offs]

**Recommendation:** [Clear statement of recommended path forward]

**Risk Level:** [Low | Medium | High | Critical] based on security and operational concerns

### 2. Context

**Question/Problem:**
[What decision needs to be made or what problem needs solving?]

**Background:**
[Relevant history, constraints, and context]

**Constraints:**

- Timeline: [constraint]
- Technical: [constraint]
- Business: [constraint]

### 3. Analysis by Perspective

#### 3.1 Architecture (System Design)

**Analysis:**
[Assessment of design patterns, scalability, maintainability]

**Recommendations:**

- [Recommendation 1]
- [Recommendation 2]

**Concerns:**

- [Concern 1 with severity]
- [Concern 2 with severity]

---

#### 3.2 Code Quality & Security

**Analysis:**
[Assessment of complexity, code smells, maintainability, and security posture]

**Findings:**

| Severity | Issue | Location | Recommendation |
| --- | --- | --- | --- |
| Critical | [issue] | [file:line] | [fix] |
| High | [issue] | [file:line] | [fix] |

**Security Posture:** [Excellent | Good | Needs Improvement | Critical Issues]

---

#### 3.3 Testing & Quality

**Analysis:**
[Assessment of testability, edge cases, quality gates]

**Recommendations:**

- [Recommendation 1]
- [Recommendation 2]

**Edge Cases Identified:**

- [Edge case 1]
- [Edge case 2]

**Test Coverage Required:**

- [Test scenario 1]
- [Test scenario 2]

---

#### 3.4 Operations & ALM

*Include when deployment, environment strategy, or operational concerns are relevant.*

**Analysis:**
[Assessment of environment strategy, solution architecture, deployment pipelines]

**Recommendations:**

- [Recommendation 1]
- [Recommendation 2]

**Deployment Strategy:**
[Brief description of recommended deployment approach]

---

#### 3.5 Documentation

*Include when documentation gaps affect the decision.*

**Documentation Gaps:**

- [Gap 1]
- [Gap 2]

---

### 4. Assumptions & Challenges

**Unstated Assumptions:**

- [Assumption 1] — [why it matters if wrong]
- [Assumption 2] — [why it matters if wrong]

**Edge Cases:**

- [Edge case 1] — [current handling or gap]
- [Edge case 2] — [current handling or gap]

### 5. Final Recommendation

**Chosen Path:** [Clear statement]

**Rationale:**
[Why this recommendation over alternatives, addressing all major concerns]

**Alternatives Considered:**

| Alternative | Pros | Cons | Why Not Chosen |
| --- | --- | --- | --- |
| [Option A] | [pros] | [cons] | [reason] |
| [Option B] | [pros] | [cons] | [reason] |

**Trade-offs Accepted:**

- [Trade-off 1: what we gain vs what we sacrifice]
- [Trade-off 2]

### 6. Action Items (Priority Order)

**Phase 1: [Name]** (Priority: Critical)

- [ ] Action item 1 — Effort: [estimate]
- [ ] Action item 2 — Effort: [estimate]

**Phase 2: [Name]** (Priority: High)

- [ ] Action item 3
- [ ] Action item 4

### 7. Risks & Mitigation

| Risk | Likelihood | Impact | Mitigation Strategy |
| --- | --- | --- | --- |
| [Risk 1] | High/Med/Low | Critical/High/Med/Low | [how to mitigate] |
