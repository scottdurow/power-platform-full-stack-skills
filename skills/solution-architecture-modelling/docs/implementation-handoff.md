# Coding-agent implementation boundary

The planning model should reduce implementation ambiguity without pretending to replace detailed design or source code.

## Safe implementation boundary

A coding agent may use the model to:

- scaffold declared projects and source roots
- generate table, column, relationship, choice, contract, and test skeletons from explicit metadata
- implement reviewed UI screens, actions, and states
- enforce declared access rules and lifecycle transitions
- run the declared validation, build, and test commands

A coding agent must stop rather than guess when the model leaves unresolved:

- permanent Dataverse logical names, schema names, types, ownership, choice values, or cascade behavior
- external operation names, request/response contracts, errors, authentication, timeout, retry, or idempotency
- identity mode, privilege scope, or consequential transition authority
- retention, residency, legal basis, evidence capacity, or licensing constraints
- a blocking assumption, high-impact open risk, conditional decision, or failed fitness threshold

## Power Platform implementation policy

New implementation work uses Generative Pages, MCP Apps widgets, PCF controls, Code Apps, Power Pages code sites, and new Copilot Studio Workflows. It does not create Canvas Apps, Custom Pages, Power Fx, classic Agent Flows, or Power Automate cloud flows.

Legacy-only components require an approved exception and retirement work. A coding agent maintains the minimum existing surface necessary and must not expand its scope or introduce new dependencies on it.

## Contracts

Architecture-significant operations declare:

- provider and consumers
- version and status
- data flows
- operation intent
- request and response schemas
- errors
- timeout and retry policy
- idempotency or reconciliation behavior
- authentication
- source evidence and assumptions

External data flows require a contract and security crossing under the full planning profile.

## Authorization and state

Access rules describe operation-level authorization. They complement, but do not replace, platform security roles and table permissions.

Each rule states subject, resource, operations, scope, enforcement, denial behavior, and security tests.

State models describe consequential entity lifecycles. Each transition includes source state, target state, trigger, authorized subjects, preconditions, effects, and optional failure state.

Clients should request a governed transition. They should not write approval or dispatch state directly.

## Provisionable Dataverse metadata

For a Dataverse-backed implementation-ready model, every entity includes:

- logical and schema table names
- singular and collection display names
- ownership, primary name, auditing, and change tracking
- owner, source of truth, residency, and retention
- column logical/schema/display names
- text lengths, file limits, date behavior, defaults, formats, and lookup targets where applicable
- stable choice schema names and numeric values
- relationship schema names and cascade behavior

These values are permanent or expensive to change. Review them before provisioning.

## Change impact

The `impact` command builds an exact-ID reverse-reference graph. It supports top-level and nested records, including criteria, stages, actions, states, transitions, contract operations, and tests.

Review records are reported as affected leaves rather than used as unlimited graph bridges. This keeps impact conservative without turning every change into a whole-model result.

Use impact analysis before changing:

- external systems and contracts
- persistent schemas or choice sets
- lifecycle transitions or access rules
- decisions and assumptions
- UI states and actions
- shared architecture components

Impact is a review aid. It does not classify backward compatibility or generate migrations automatically.
