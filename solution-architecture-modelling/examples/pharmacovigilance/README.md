# Pharmacovigilance Safety Case Management

This is a **Level 2** worked example: materially more complex than a simple approval or grants service, but deliberately bounded below a global end-to-end pharmacovigilance platform. It models authenticated safety reporting, follow-up, duplicate and immutable-version handling, medical assessment and electronic sign-off, and regulatory E2B submission recovery.

The model is a planning and review artifact. It does not claim that any jurisdiction, reporting clock, terminology license, product-master contract, gateway profile, certificate, electronic-signature control, retention schedule, or regulator procedure has been approved.

## Review entry points

- `generated/model.json` is the compiled payload rendered by the workbench viewer.
- `generated/usefulness-assessment.md` records the ten structural usefulness checks and the `planned-not-observed` usability-evidence caveat.
- `generated/logic-determinism.md` separates probabilistic extraction from deterministic workbench/review controls and maps both to evaluations and stage RACI.
- `prototype.html` is the self-contained interaction review artifact.
- `model/model.yaml` states scope, open questions, constraints, and design rules.
- `model/purpose/scenarios.yaml` contains four scenarios and actor-only RACI for all 20 stages.
- `model/realizations.yaml` maps exactly one implementation realization to every stage.
- `model/data/` separates identifiable source data, pseudonymized case processing, immutable versions, signatures, submission attempts, and acknowledgements.
- `model/security/` defines access rules, trust and data boundaries, and every external crossing.
- `model/architecture/implementation.yaml` is the ordered coding-agent handoff and deployment dependency graph.
- `model/views/` contains plan, context, overview, RACI, runtime, data-flow, ERD, security, technology, deployment, and storyboard perspectives.

The checked-in `generated/` pack is a reproducible projection of canonical YAML and `prototype.html`. Do not edit generated files directly.

## Complexity represented

The example includes eight human actors:

1. Reporter
2. Safety Intake Specialist
3. Safety Case Processor
4. Medical Reviewer
5. Regulatory Submission Specialist
6. Safety Service Owner
7. Privacy and Security Officer
8. Safety Platform Support Operator

The four scenarios each contain three to six distinct business stages:

1. **Report and follow-up**: capture, minimum-information and clock verification, grounded extraction proposal, accountable follow-up planning, and immutable follow-up version.
2. **Duplicate and version handling**: candidate identification, PCF chronology/version comparison, accountable rejection or deferral, and an independent correction version. Confirmed linking, merge, and unmerge are deliberately deferred.
3. **Medical assessment and sign-off**: assessment preparation, terminology/product validation, medical judgement, signature-currency verification, and electronic sign-off.
4. **Regulatory submission and recovery**: destination-specific preparation, accountable release, E2B transmission, rejection handling, unknown-acknowledgement reconciliation, and corrected resubmission.

Every stage names human `responsible`, `accountable`, `consulted`, and `informed` assignments separately from `performedBy` actors and systems. Automation never appears in the RACI fields.

## Modern Power Platform shape

The design uses only modern surfaces:

- Authenticated **Power Pages code-first** reporting and My Reports
- **Power Apps Code App** safety processing and regulatory workbench
- Model-driven app **Generative Page** for medical assessment and sign-off
- **PCF** chronology and duplicate/version comparison controls
- Grounded **Copilot Studio agent** for source-cited extraction proposals only
- New **Copilot Studio Workflows** for follow-up, correction handoff, submission orchestration, and acknowledgement recovery
- Dataverse **Custom APIs and plug-ins** for atomic acceptance, pseudonymization, versioning, duplicate decisions, medical assessment, electronic signature, regulatory release, and purpose-bound re-identification
- Versioned custom connectors for terminology, product master, and regulator gateway contracts
- Managed-solution ALM with environment variables, connection references, migrations, validation, and one promoted artifact hash

The example contains no Canvas Apps, Custom Pages, Power Fx, classic Agent Flows, or Power Automate cloud flows.

## Information and accountability boundaries

Direct reporter and patient identifiers are held in a restricted identity vault. General processing, AI grounding, telemetry, reference lookups, and regulator operations use pseudonymous case identity and minimized content. Re-identification is a separate server operation requiring an approved purpose, role, case, field allowlist, expiry, and immutable disclosure audit.

AI output is stored as advice with source spans, uncertainty, model version, prompt version, and generation time. The agent identity cannot update accepted case facts or create duplicate, medical, signature, clock-override, release, or submission decisions.

Accepted source, case versions, duplicate decisions, assessments, signatures, released messages, attempts, and acknowledgements are append-only evidence. Follow-up and correction create a new version. A changed version or reference snapshot makes earlier medical currency stale and blocks release until renewed review and signature.

Gateway transport is not regulatory acceptance. Rejection and acknowledgement-unknown are explicit states. Recovery queries the original operation identity and message hash before any replay.

## Prototype review tasks

The prototype includes a state switcher for structured walkthroughs, but reviewers should complete the actual commands as well.

### 1. Reporter intake and follow-up

Enter a report, expire the session, and confirm My Reports and protected draft content are hidden. Reauthenticate and confirm only the preserved draft and reporter-owned records return. Submit with missing reporter contact information, correct the exact error without losing other values, submit, find the reference, track the reporter-safe processing status, answer purpose-limited follow-up in My Reports, and explain why the result is a new version.

### 2. Processor review and follow-up planning

Open the accepted pseudonymized source in the processing workbench. Verify current version and clock evidence, distinguish grounded extraction advice from accepted facts, request only the missing outcome and final-dose information, then review the immutable follow-up version after it returns. Do not enter the reporter surface or request broad direct identifiers.

### 3. Duplicate and version handling

Open the highest-scoring candidate without treating the score as a decision. Compare chronology and exact hashes. Introduce a changed candidate during review, verify the stale decision is blocked and rationale preserved, reload both current hashes, reject the candidate because the exposure episodes differ, then create a separate superseding correction version. Confirm both cases and all prior versions remain, and confirm no accept, merge, or unmerge command is exposed.

### 4. Medical sign-off

Review version 3 and its reference provenance. Trigger terminology outage and confirm entered work remains while assessment commit and sign-off are disabled. Retry successfully, record the version 3 assessment, attempt to sign after follow-up makes version 4 current, then renew the assessment against recovered references and sign exact version 4.

### 5. Regulatory recovery

Confirm unresolved production prerequisites expose no release command. Switch to the separately certified sandbox evidence state, release there, and inspect rejection. For an unknown operation, verify that pending, not-found, and contradictory evidence expose no mutating command, while a verified late rejection exposes correction only. Create corrected lineage, resubmit in the sandbox, and verify Accepted is backed by authenticated positive evidence matching the current replacement, operation, attempt, hash, destination, and profile.

Each storyboard has exactly one corresponding usability test in `model/governance/test-cases.yaml`. Together they cover every scenario stage.

## Review questions

Reviewers should challenge, not infer, the following:

- Which jurisdictions and product authorizations are in the first release?
- What event starts each reporting clock, which calendar applies, and are pauses or overrides permitted?
- Which terminology and product-master versions are authoritative, licensed, historically queryable, and available during outage?
- Which E2B profiles, gateways, certificates, sender identities, acknowledgements, status queries, retries, and regulator contacts are certified?
- Which electronic-signature and reauthentication controls satisfy applicable electronic-record requirements?
- What residency, backup, retention, deletion, legal-hold, data-rights, and re-identification rules apply?
- What case, version, source, file, AI, lookup, gateway, telemetry, licensing, capacity, and support volumes are approved?

## Production stop conditions

**Do not provision irreversible production metadata, enable AI extraction, enable a destination, or promote to production while any applicable condition below is unresolved.**

- Signed jurisdiction and reporting-clock policy matrix is absent or untested.
- Product authorization, expectedness, or destination applicability is not authoritative.
- Terminology or product-master contract, license, historical version access, outage behavior, or fallback is unapproved.
- Gateway profile, certification, certificate lifecycle, acknowledgement authenticity, status query, retry, idempotency, or regulator-contact procedure is unproved.
- Electronic-signature identity, intent, time, reauthentication, audit, retention, or stale-currency control is unapproved.
- Reversible confirmed-duplicate linking lacks approved canonical-case selection, source ownership, lineage, unmerge authority, concurrency, downstream-currency, and audit behavior.
- Privacy impact, threat model, pseudonymization, re-identification purpose, field security, residency, backup, retention, deletion, or legal hold is unapproved.
- Capacity, licensing, cost, support ownership, monitoring, incident response, or recovery evidence is outside the approved operating envelope.
- Any required unit, concurrency, contract, security, accessibility, usability, agent evaluation, Workflow node, migration, recovery, deployment, or smoke test fails.
- Test and validation did not receive the same managed artifact hash proposed for production.

The normal validator intentionally reports warnings while these assumptions and high-impact risks remain open. Those warnings are review work, not defects to suppress.

## Validate and generate

From the repository root:

```powershell
node .\bin\solution-architecture.mjs validate .\examples\pharmacovigilance\model
node .\bin\solution-architecture.mjs assess .\examples\pharmacovigilance\model --strict
node .\bin\solution-architecture.mjs generate .\examples\pharmacovigilance\model --out .\examples\pharmacovigilance\generated
```

Normal validation should pass with zero errors and retain warnings for unresolved assumptions and open high-impact risks. Strict lint should remain a release gate and is expected to fail until the production stop conditions are resolved or the enabled scope is explicitly narrowed.
