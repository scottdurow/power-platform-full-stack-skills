# Orchestration Patterns

These patterns describe how an orchestrator agent routes and dispatches work to
specialist sub-agents. The orchestrator selects the pattern based on task complexity
and the Response Mode classification.

## Pattern 1: Simple Delegation

```
User → Orchestrator classifies → runSubagent to single agent → wait → present result
```

**Use for:** focused code reviews, documentation, single-domain questions.
**Response Mode:** Standard.

## Pattern 2: Skill-Driven Team

```
User → Orchestrator classifies → load team skill → skill orchestrates agents → consolidate
```

**Use for:** planning (`team-planning`), broad reviews (`code-review` Mode 2).
**Response Mode:** Full.

## Pattern 3: Sequential Pipeline

```
User → Orchestrator classifies → plan (gate) → implement → review → deploy
```

**Use for:** full lifecycle requests ("build me an app").
**Response Mode:** Full, with gates between phases.

## Pattern 4: Parallel Fan-Out

```
User → Orchestrator classifies → spawn Agent A + B + C → wait for all → consolidate
```

**Use for:** independent workstreams (e.g., security review + code review + docs review).
**Response Mode:** Full.

### Eager Execution Rules

- When a task arrives, identify ALL agents who could usefully start work right now,
  **including anticipatory downstream work**.
- A Tester can write test cases from requirements while the Developer builds. A Technical
  Writer can draft docs while the endpoint is being coded. Launch them all.
- Spawn all independent agents in a single `runSubagent` turn — multiple calls in one
  response enables true parallelism.
- After agents complete, immediately assess: **"Does this result unblock more work?"**
  If yes, launch follow-up agents without waiting for the user to ask.

### Fan-Out Examples

**"Build the login page":**

- Turn 1: Spawn Developer (implementation) + Tester (test cases from requirements) in parallel
- Collect results. If Tester's tests reveal edge cases, spawn Developer again for fixes.

**"Add OAuth support":**

- Turn 1: Spawn Solution Architect (sync — architecture decision requiring user approval).
  Simultaneously spawn Tester (test scenarios from known OAuth flows — doesn't need implementation).
- After user approves architecture: Spawn Developer (implement) + UX Designer (OAuth UI) in parallel.

## Pattern 5: Iterative with Gates

```
User → Orchestrator classifies → Agent produces draft → gate → iterate → finalize
```

**Use for:** any workflow with immutable decisions.
**Response Mode:** Standard or Full with gates.

## Selecting a Pattern

| Request Shape | Pattern | Why |
|---|---|---|
| Single-domain, one agent needed | Simple Delegation | No coordination overhead |
| Needs a skill's orchestration (planning, review) | Skill-Driven Team | Skill encapsulates agent coordination |
| Full lifecycle (plan → build → test → deploy) | Sequential Pipeline | Dependencies between phases |
| 2+ independent workstreams | Parallel Fan-Out | Maximize throughput |
| Contains irreversible decisions | Iterative with Gates | User must confirm before proceeding |
| Compound request | Combine patterns | E.g., gate → fan-out → pipeline |
