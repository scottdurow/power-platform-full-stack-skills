# Cross-Border Trade Finance Exception Orchestration

This is a Level 3 worked example for a regulated, cross-border trade-finance service. The canonical source is the split YAML model under `model/`; `prototype.html` is the reviewable interaction contract. Start with `generated/model.json` (the compiled payload, opened in the workbench), `generated/usefulness-assessment.md`, and `generated/logic-determinism.md`. The logic report explicitly shows that the Copilot Studio extraction agent is probabilistic while the role-filtered MCP widget is deterministic. Generated files are reproducible projections and must not be edited directly.

## Why this is Level 3

The design is materially more complex than a single regulated case-management workflow because one instruction crosses several independently authoritative domains at once:

- an external corporate identity is scoped first to a bank account and then to entitled legal entities;
- documents are immutable, versioned, hash-addressed, extracted by AI, examined by a human, and cured without replacing prior evidence;
- sanctions evidence is minimized and isolated from general operations, corporate users, search, exports, telemetry, and role-filtered MCP results;
- credit, issuance, amendment, and recovery use independent maker-checker authority and atomic server-side enforcement;
- Core Trade and SWIFT may accept an instruction while losing the response, so transport failure becomes `Unknown Outcome`, never assumed failure or success;
- a regional outage atomically disables a persistent route control and seals an immutable snapshot of all affected operations; partial reconciliation remains contained until the complete snapshot is resolved, independently authorized, verified, and reopened by a distinct service owner;
- residency, legal hold, retention, nonrepudiation, timers, follow-the-sun handoffs, and managed-solution release controls apply across the complete lifecycle.

The model contains five scenarios and 24 stages. Every stage has actor-only RACI, actual performers, direct requirement traces, one reasoned realization, and storyboard coverage.

## Modern Power Platform shape

The solution uses only current code-first and extensibility surfaces:

- account-scoped Power Pages code-first corporate portal;
- Power Apps Code App trade operations control tower;
- model-driven Generative Page for restricted compliance review;
- PCF document-version and discrepancy comparison control;
- role-filtered MCP App transaction brief;
- supervised Copilot Studio extraction and explanation agent;
- new Copilot Studio Workflows for extraction, timers, handoffs, screening, credit, dispatch, recovery, and amendment;
- Dataverse Custom APIs and .NET plug-ins for atomic submission, decision, operation-lock, reconciliation, route containment, and route reopening integrity;
- Dataverse for operational records, route controls and incidents, restricted ownership, immutable decisions, external-operation evidence, legal hold, and audit evidence.

There are no Canvas Apps, Custom Pages, Power Fx formulas, classic Agent Flows, or Power Automate cloud flows in the design.

## Canonical model inventory

- 11 human or study actors, including the non-business usability handoff facilitator
- 12 requirements with stable acceptance criteria
- 5 scenarios with 3-6 stages each
- 89 components and 25 explicit relationships
- 15 persistent Dataverse entities plus 16 message schemas
- 13 stable Dataverse choice sets
- 25 data flows and 12 versioned domain or external contracts
- 10 trust/data boundaries and 8 controlled crossings
- 14 access rules and 6 lifecycle state models
- 24 reasoned stage realizations
- 10 stable-ID screens and 5 complete storyboards
- 24 acceptance, security, contract, recovery, accessibility, deployment, and usability tests
- 14 implementation artifacts and 8 dependency-ordered work items
- 14 required and focused architecture views

## Scenario review tasks

These are facilitated handoff studies, not role-play by one participant. Use a representative person and a separate authenticated browser context for each named role. End or isolate each session before the next participant starts, retain only modeled handoff references, and record the acting subject and handoff time. The facilitator observes but never performs a business action.

### 1. Corporate submission and versioned upload

Use separate Corporate Trade Preparer and Corporate Trade Authorizer participants, followed by a read-only Document Examiner handoff check.

1. Expire and recover the preparer session, then verify My Transactions returns only the signed-in account and entitled legal-entity records.
2. Open one owner-scoped transaction and identify assignment, status, and next action.
3. Trigger required-field validation and confirm entered data remains available.
4. Attempt to select an unentitled legal entity and confirm the denial reveals no other-entity data.
5. Upload a replacement document and identify current and superseded versions and hashes.
6. Seal the current application and document pack.
7. Attempt self-approval as the preparer.
8. Introduce a newer version after sealing and confirm stale authorization is blocked.
9. Authorize the current sealed version as the distinct authorizer and find the accepted reference and examination handoff.

### 2. Documentary examination and cure

Use separate Document Examiner and Corporate Trade Preparer participants.

1. Compare the current source, prior version, and cited AI extraction.
2. Record a discrepancy with source version, citation, governing rule, materiality, rationale, and approved corporate text.
3. Issue a timed cure request and confirm internal commentary is absent from the corporate view.
4. Submit a new immutable cure version.
5. Introduce another cure during re-examination and confirm the stale disposition command is refused.
6. Reload the current cure as a separate command, then record the current disposition or route it to separate waiver authority.

### 3. Restricted sanctions decision

Use separate general Operations Maker, assigned Sanctions Analyst, and Sanctions Officer participants.

1. Inspect the minimized screening facts and bounded operations hold.
2. Confirm the general role receives only generic denial, Financial Crime Compliance ownership, and the Compliance Access Review path; case reference, match detail, analyst evidence, transaction context, state tabs, and restricted actions must not render.
3. Review screening provenance, minimized facts hash, and restricted evidence as the assigned analyst.
4. Record findings without clearing the case.
5. Record the final outcome as the separate officer and confirm only the approved bounded status leaves compliance.

### 4. Credit and issuance maker-checker

Use separate Credit Officer, Operations Maker, Operations Checker, and Resilience Manager participants.

1. Find expired authority and refresh KYC, facility, exposure, conditions, authority, expiry, and sanctions status.
2. Record the credit decision against current evidence.
3. Prepare the issuance instruction as maker.
4. Attempt to approve the same instruction as maker and confirm explicit denial.
5. Approve the current instruction as the independent checker.
6. Dispatch the reserved Core Trade and SWIFT operations once.
7. Lose the SWIFT response, confirm `Unknown Outcome` with retry disabled, and use the local action that opens recovery for the original SWIFT operation identity and request hash.

### 5. Unknown outcome and regional recovery

Use separate Resilience Manager, Operations Maker, Operations Checker, and Trade Finance Service Owner participants.

1. Contain the failed route and confirm Route Control is disabled atomically while a fixed affected-operation snapshot, hash, owner, and last safe states remain visible.
2. Reconcile Core Trade and SWIFT twice: first observe explicit partial reconciliation and blocked reopening, then reach zero unresolved operations using original identities and request hashes.
3. Prepare no action, same-key replay, or a linked amendment using authoritative evidence.
4. Attempt to self-approve the recovery strategy as maker.
5. Authorize the current strategy as an independent checker.
6. Execute and verify the approved path while the route remains contained.
7. Attempt reopening as the Resilience Manager and confirm non-destructive authority denial.
8. Reopen only in the separate service-owner session after reviewing zero unresolved operations, decision and verification hashes, current row version, and passing route health.

## Architecture review tasks

Reviewers should answer these questions from the model rather than from implied behavior:

1. Can every consequential outcome be traced to exactly one accountable actor, separate responsible roles, performers, current source version, and immutable evidence?
2. Are account and legal-entity boundaries enforced at both the interface and server operation, including non-disclosing denial?
3. Is every sanctions field justified by minimization policy, and are restricted fields absent from unauthorized transport rather than merely hidden?
4. Can Core Trade and SWIFT prove authoritative status using the original operation identity and request hash after a lost response?
5. Does every recovery path preserve the last safe state, operation lock, maker-checker separation, and nonrepudiation evidence?
6. Do persistent schemas declare source of truth, owner, classification, residency, retention, auditing, relationships, and legal-hold behavior?
7. Can every code, connector, workflow, plug-in, configuration, and deployment artifact be built and tested in dependency order without guessing a contract?

## Hard-stop conditions

The following are implementation or release gates, not optional follow-up notes:

1. **Corporate identity mapping:** do not enable submission until `ASM-001` proves deterministic account and legal-entity entitlement, revocation, and non-disclosing denial using isolated organizations.
2. **Core and SWIFT semantics:** do not enable automated external dispatch until `ASM-002` is resolved with versioned provider contracts and passing accepted-but-lost-response, status-enquiry, duplicate, contradiction, regional-failure, and same-key replay tests.
3. **Residency:** do not process affected legal entities until `ASM-003` has an approved country-by-country storage, backup, extraction, telemetry, support-export, and subprocessor location matrix.
4. **Sanctions minimization:** do not automate screening until `ASM-004` proves the minimized request and returned evidence are both policy-compliant and sufficient for an accountable officer decision.
5. **Critical open risks:** `risk-duplicate-external-effect` and `risk-residency-breach` must be closed or explicitly accepted by authorized governance; an ordinary lint warning waiver is not sufficient.
6. **Server-side integrity:** do not expose decision or dispatch actions until every planned Custom API and plug-in is implemented, registered, solution-managed, and tested for role, version, prerequisite, evidence hash, concurrency, and maker-checker behavior.
7. **Restricted transport:** do not release the compliance page or MCP widget if any restricted sanctions field appears in an unauthorized response, browser transport, search, export, telemetry record, or corporate message.
8. **Recovery evidence:** do not reopen a failed route while any affected operation remains contradictory or unknown without the approved bounded manual fallback.
9. **Legal hold:** do not activate automated disposal until held and unheld records have passed the same retention run and active scoped records are proven undeletable.
10. **Managed release:** do not promote to production until strict lint, code builds, solution checker, migrations, contract/security/recovery/accessibility tests, and post-import smoke tests pass against the exact managed artifact hash tested in test.

`mtf_ExternalDispatchEnabled` defaults to `false`. Production enablement is a separate service-owner approval after all provider and recovery hard stops close.

## Validate and review

From the repository root:

```powershell
node bin\solution-architecture.mjs validate examples\trade-finance\model
node bin\solution-architecture.mjs lint examples\trade-finance\model
node bin\solution-architecture.mjs assess examples\trade-finance\model --strict
node bin\solution-architecture.mjs generate examples\trade-finance\model --out examples\trade-finance\generated
```

To review the self-contained prototype:

```powershell
npx --yes http-server examples\trade-finance -p 8137 -a 127.0.0.1
```

Then open `http://127.0.0.1:8137/prototype.html`.

## Current caveats

- External contracts are deliberately provisional until provider-owned schemas, authentication, timeout, idempotency, enquiry, and regional guarantees are verified.
- The residency country matrix and legal approval are not supplied by this example.
- The prototype demonstrates state, authority, and recovery comprehension; it is not connected to live providers or production identity.
- The role picker demonstrates isolated role-rendering behavior for review, but production owner/team list filtering, logout, account switch, role removal, entitlement revocation, session expiry, BFCache, storage, and service-worker cache behavior require `test-security-owner-session-isolation` against real authenticated sessions.
- AI extraction and explanation are proposal-only. No model output is a discrepancy, sanctions clearance, credit approval, issuance authorization, amendment approval, or recovery decision.
- The structural usefulness score does not prove representative usability or provider fitness; those remain `planned-not-observed` until verified evidence is linked.
