# Community Grant Awards and Appeals

This is **Level 1** of the increasing-complexity solution-architecture portfolio. It models one bounded public-service solution with three end-to-end scenarios, five human actors, two external integrations, and explicit recovery from consequential failure.

Start review with `generated/model.json` (the compiled payload, opened in the workbench), `generated/usefulness-assessment.md`, and `generated/logic-determinism.md`. The checked-in generated pack is a reproducible projection of the canonical YAML and `prototype.html`; update it only through the generator.

The example is intentionally compact, but it is not a component sketch. The canonical split YAML covers requirements, actor-only RACI, stage realizations, Dataverse schemas, external contracts, security crossings, lifecycle transitions, risks, quality scenarios, tests, implementation artifacts, ordered work, and focused review views.

## Level 1 focus

- One authenticated Power Pages code-first portal for applicants.
- One model-driven operations app with a React and TypeScript Generative Page.
- One PCF blind-scoring and conflict-control component.
- One grounded Copilot Studio policy assistant.
- Current Copilot Studio Workflows for registry verification, assessment assignment, finance commitment, and independent appeal review.
- Dataverse Custom APIs and plug-ins for submission, assessment readiness, conflict-safe scoring, moderation, atomic budget reservation, and finance reconciliation.
- No Canvas Apps, Custom Pages, Power Fx, classic Agent Flows, or Power Automate cloud flows.

## Scenarios

1. **Submit and verify an application**: prepare, validate, submit once, verify the organisation registry, recover from registry failure, and confirm assessment readiness.
2. **Assess and award safely**: assign blind assessment, block a conflicted assessor, record scores, moderate, survive a concurrent budget race, and reconcile an unknown finance outcome.
3. **Appeal and recover**: submit an appeal, verify admissibility and reviewer independence, preserve the original decision, record a varied outcome, and reconcile budget and finance recovery.

Every stage appears in each relevant role-specific storyboard and in the prototype's stage rail. Seven storyboards cover applicant submission, officer readiness, assessor scoring, officer moderation and recovery, service-owner award decision, applicant appeal tracking, and independent appeal review. Stable `data-screen-id`, `data-action-id`, and `data-state-id` values in `prototype.html` match `model/ui/interfaces.yaml`.

## Review questions

- Can an applicant tell the difference between submitted, registry pending, registry unavailable, ready for assessment, and final?
- Does an expired session hide every protected record, and does reauthentication restore only the server-resolved organisation's records?
- Does policy guidance remain visibly cited and advisory rather than becoming an eligibility or award decision?
- Can a conflicted or unassigned assessor discover applicant identity, protected evidence, search results, exports, or score operations through any route?
- Are source scores, moderation, the award decision, budget reservation, and finance status visually and structurally separate?
- Does the budget-race state make clear that no partial award or reservation was created?
- Does Finance Unknown Outcome block another create and direct staff to reconcile the original operation identity?
- Is the appeals officer demonstrably independent, and do original assessment and award records remain immutable?
- Can reviewers identify the accountable human actor separately from every automated performer at every stage?

## Review tasks

Use the self-contained `prototype.html` and the seven role-specific task definitions in `model/governance/test-cases.yaml`:

- As an applicant, recover an expired session, confirm organisation scope, submit once, and interpret staff-owned verification and readiness handoffs.
- As a grants officer, recover the existing registry check and record an attributable assessment-readiness decision.
- As an independent assessor, declare conflict status, score blind evidence, and identify where assessor authority ends.
- As a grants officer, own conflict reassignment, preserve source scores, record moderation, and reconcile an uncertain finance result.
- As the service owner, review conflict-safe evidence and moderation, then handle a stale budget position without overcommitment.
- As an applicant, submit an appeal and distinguish admissibility, independent review, outcome, pending recovery, and final status without performing staff actions.
- As an appeals officer, enforce independence, review immutable evidence, record the outcome, and hand budget and finance recovery to Grants Operations.

Record completion, assistance, errors, state comprehension, proposed unsafe actions, backtracking, and recovery confidence. The model does not claim that these tasks have passed; all fitness checks remain `planned` until evidence is attached.

## Stop conditions

Implementation must stop rather than guess when any of these conditions applies:

- `ASM-001`: the registry owner has not supplied a versioned lookup contract and tested success, not-found, timeout, rate-limit, and replay behavior.
- `ASM-002`: finance cannot prove idempotent commitment creation, authoritative status lookup by operation identity, and safe amendment or cancellation.
- `ASM-003`: external identity cannot be mapped deterministically to exactly one active organisation authority record.
- Owner-scope abuse or session-expiry testing returns another organisation's record, accepts browser-supplied organisation authority, or exposes protected summaries before reauthentication.
- Conflict abuse testing exposes applicant identity or protected evidence, or permits a score without current clearance.
- The atomic budget concurrency test allows reserved budget to exceed total budget, creates a partial award, or reserves twice for one operation identity.
- Finance recovery issues a second create after Unknown Outcome or cannot identify an owner and last safe state.
- Reviewer-independence checks allow an original assessor, moderator, or award decision maker to decide the appeal.
- A critical usability or accessibility finding remains unresolved in any storyboard task.
- Test and production cannot receive the same managed solution artifact hash with separate settings and connection references.

The recorded fallbacks are human registry verification and manual two-person finance reconciliation while retaining the atomic Dataverse budget reservation. These are explicit alternatives, not silent automation workarounds.

## Validate and generate

From the repository root:

```powershell
node bin/solution-architecture.mjs validate examples/community-grants/model
node bin/solution-architecture.mjs assess examples/community-grants/model --strict
node bin/solution-architecture.mjs generate examples/community-grants/model --out examples/community-grants/generated
```

Normal validation is expected to pass with warnings for the open critical finance risk, high registry risk, and three unresolved assumptions. Those warnings are review gates. Strict lint should remain blocked until the assumptions are evidenced or rejected with an approved fallback.
