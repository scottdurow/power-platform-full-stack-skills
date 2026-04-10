# Cross-Agent Coordination

The orchestrator's state file is the **single coordination point** between all sub-agents.
Sub-agents do NOT read or write to the orchestrator's state file directly. The
orchestrator mediates all context passing.

## Coordination Flow

```
Orchestrator reads state
  → extracts decisions, directives, prior outputs
  → injects into spawn prompt for Agent B
    → Agent B works with full context
    → Agent B reports results
  → Orchestrator writes results back to state
  → Orchestrator injects updated context into Agent C's spawn prompt
```

## What the Orchestrator Passes to Each Sub-Agent

| Context | Source in State | Purpose |
|---|---|---|
| **Decisions made so far** | `immutableDecisions` | Prevents agents from contradicting confirmed choices |
| **Prior agent outputs** | `delegations[].result` + `outputArtifacts` | Gives downstream agents upstream context |
| **User directives** | `directives` | Ensures agents respect user preferences |
| **Lessons learned** | `lessonsLearned` (high severity) | Prevents agents from repeating known pitfalls |
| **Blockers** | `blockers` | Ensures agents know what to avoid |

## What the Orchestrator Captures from Each Sub-Agent

| Output | Destination in State | Purpose |
|---|---|---|
| **Decisions made** | `delegations[].result`, optionally `immutableDecisions` | Shared knowledge for downstream agents |
| **Artifacts produced** | `delegations[].outputArtifacts` | File paths for downstream agents and audit |
| **Lessons learned** | `lessonsLearned` | Accumulates team knowledge |
| **Blockers discovered** | `blockers` | Flags issues for follow-up |
| **Follow-up work needed** | Triggers next spawn | Enables eager execution |

## Handoff Pattern

When Agent B depends on Agent A's output:

1. Orchestrator spawns Agent A, waits for completion.
2. Orchestrator updates state with Agent A's results (Gate G).
3. Orchestrator reads Agent A's `delegations[].result` and `outputArtifacts`.
4. Orchestrator includes Agent A's output in Agent B's `PRIOR AGENT OUTPUTS` section.
5. Agent B receives everything it needs — never reads Agent A's files to find context.

## Parallel Fan-Out Coordination

When multiple agents run in parallel:

1. Orchestrator spawns all agents in a single turn.
2. All agents work independently — no shared writes, no cross-agent dependencies.
3. Orchestrator collects all results.
4. Orchestrator runs consolidation (cross-reference, merge decisions, detect contradictions).
5. Orchestrator records all results to state before launching follow-up work.

## Rules

- Sub-agents NEVER communicate with each other directly.
- Sub-agents NEVER read the orchestrator's state file.
- The orchestrator is responsible for extracting relevant context from state and
  injecting it into spawn prompts.
- When Agent B depends on Agent A's work, always pass Agent A's results explicitly —
  never assume Agent B can find them.
- Every delegation must be recorded in state before spawning (Gate F) and after
  completion (Gate G).
