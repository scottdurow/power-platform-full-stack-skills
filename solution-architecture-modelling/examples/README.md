# Solution architecture example portfolio

The examples are reference models for human architecture review and coding-agent handoff. They are not product demonstrations and do not claim that planned fitness or usability studies have passed.

## Baseline and increasing complexity

[Tenant Repairs](tenant-repairs/README.md) is the full baseline worked example. The following domain examples form the strict complexity ladder:

| Level | Example | Actors | Scenarios | Stages | Components | External systems | Schemas | Data flows | UI states | Risks |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | [Community Grants](community-grants/README.md) | 5 | 3 | 14 | 60 | 2 | 17 | 20 | 29 | 8 |
| 2 | [Pharmacovigilance](pharmacovigilance/README.md) | 8 | 4 | 20 | 77 | 3 | 22 | 24 | 34 | 11 |
| 3 | [Trade Finance](trade-finance/README.md) | 11 | 5 | 24 | 89 | 6 | 31 | 25 | 43 | 12 |

Repository tests require strict growth on every listed dimension. Complexity is not awarded for record count alone: each level adds a distinct review obligation.

- **Community Grants:** cross-organisation identity, assessor conflict, finite public budget, independent appeal, and finance unknown-outcome recovery.
- **Pharmacovigilance:** identifiable health-data separation, reporting clocks, immutable case versions, authoritative terminology, electronic signature currency, and regulatory acknowledgement recovery.
- **Trade Finance:** legal-entity entitlement, restricted sanctions evidence, maker-checker authority, dual external effects, residency/legal hold, and route-level containment with a sealed affected-operation population.

## Structural usefulness

Each generated pack contains `usefulness-assessment.md` and `.json`. The assessment checks:

1. Intent and scope
2. Stakeholders and concerns
3. Scenario accountability and RACI
4. Failure and recovery
5. Data, security, and contracts
6. Cross-layer traceability
7. Prototype completeness
8. Usability-study quality
9. Verification and evidence discipline
10. Coding-agent implementation handoff

All four examples currently score **100/100** and meet the `strong-structural-baseline`. This means every structural check has model evidence. It does **not** mean representative users have passed the tasks: usability evidence remains `planned-not-observed` until moderated participant evidence is linked as verified references and the relevant fitness checks pass.

Each pack also contains `logic-determinism.md` and a required `logicDeterminism` view. Prompt-based agents and AI-bearing Workflows use the reserved blue-purple-pink gradient glow; deterministic guards use restrained dashed styling. The same probabilistic glow follows those components into every interactive graph view. Each AI-bearing component traces to evaluations, deterministic guards, prohibited uses, structured output, and the RACI of every realized stage.

## Human-usable storyboard evidence

The generated architecture browser was checked in Chrome at 1280 by 768, 800 by 600, and 390 by 844.

- Desktop normal prototype area: **1004 by 336 CSS pixels** for the three complexity-ladder examples.
- Desktop expanded area: **1280 by 512 CSS pixels**.
- Reduced expanded area: **800 by 344 CSS pixels**.
- Mobile expanded area: **390 by 409-421 CSS pixels**.
- All nine example/viewport rows had zero page overflow and zero browser console/page errors.
- The frame filmstrip scrolls horizontally, the UI inspector is on demand, and the expand control preserves frame navigation while removing navigation/header/inspector competition.
- Embedded frames expose a load state so screenshots cannot silently capture an empty iframe before `srcdoc` is ready.

Representative real-click checks also covered:

- Grants: unknown finance outcome reconciles the original operation to exactly one commitment.
- Pharmacovigilance: stale duplicate versions require reload; terminology outage blocks signature and preserves work.
- Trade Finance: session expiry hides transaction rows; reauthentication restores only owner-scoped records; sanctions denial exposes no restricted case evidence; route reopening requires a distinct service owner after complete reconciliation and verification.

## Critical review corrections

Independent review found and the models now correct these issues:

- Consequential grants readiness and moderation commands now use guarded Custom APIs and plug-ins rather than direct table writes.
- Grants usability studies are role-specific rather than asking one participant to impersonate applicant, assessor, moderator, and decision maker.
- Regulatory acceptance requires an explicit verified-acknowledgement lifecycle transition; transport alone cannot produce Accepted.
- Pharmacovigilance sign-off fails closed during reference outage and after version currency changes.
- Trade-finance regional recovery now has persistent route control, route incident, immutable affected-operation snapshot, partial reconciliation, guarded containment, and guarded reopening.
- Unauthorized sanctions review renders a generic denial instead of hiding restricted evidence with CSS.
- Trade-finance validation fields are physically correctable, unknown SWIFT outcome has a local recovery route, and session expiry hides owner-scoped transaction content.

## Commands

```powershell
npm run assess:portfolio
npm run generate:portfolio
npm test
```

Load any model in the model explorer (unzip the shipped `viewer-dist.zip`, or the source project's `viewer-dist/`) — each ships as a built-in preset — or open its compiled payload and logic inventory:

- Tenant Repairs payload · logic inventory
- Community Grants payload · logic inventory
- Pharmacovigilance payload · logic inventory
- Trade Finance payload · logic inventory

Normal lint retains unresolved assumptions and high-impact risks deliberately. Strict lint remains a release gate until those facts are evidenced, rejected, or narrowed by an approved fallback.
