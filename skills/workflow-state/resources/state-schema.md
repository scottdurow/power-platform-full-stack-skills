# Canonical Workflow State Schema

State files support **multiple sessions** so that new tasks never overwrite previous
work. Each state file contains a `sessions` array — one entry per logical task or
conversation. Completed sessions are preserved as a historical record.

## Top-Level Structure

```json
{
  "workflow": "<workflow-name>",
  "projectRoot": "<PROJECT_ROOT>",
  "activeSessionId": "session-3",
  "sessions": []
}
```

## Session Object

Each element in `sessions` represents one logical task or conversation:

```json
{
  "id": "session-1",
  "label": "Short description of the task",
  "status": "active",
  "startedAt": "2026-02-23T12:00:00Z",
  "updatedAt": "2026-02-23T14:30:00Z",
  "currentPhase": "Phase 1",
  "originalRequest": "The user's verbatim prompt",
  "classification": {
    "type": "planning | implementation | review | architecture",
    "buildPath": "code-app | power-pages | hybrid | null",
    "complexity": "simple | moderate | complex",
    "responseMode": "direct | lightweight | standard | full"
  },
  "todos": [
    { "id": 1, "title": "Task label", "status": "not-started" }
  ],
  "directives": [],
  "decisions": [],
  "delegations": [],
  "orchestrationLog": [],
  "pendingGates": [],
  "blockers": [],
  "artifacts": {},
  "notes": [],
  "lessonsLearned": []
}
```

## Required Top-Level Fields

- `workflow`
- `activeSessionId` — the `id` of the currently active session (or `null` if none)
- `sessions`

## Required Session Fields

- `id` — unique identifier, e.g. `"session-1"`, `"session-2"`, etc.
- `label` — brief human-readable description of what this session is doing
- `status` — `"active"`, `"completed"`, or `"abandoned"`
- `startedAt`
- `updatedAt`
- `currentPhase`
- `todos`

## Optional Session Fields

- `originalRequest` — the user's verbatim prompt that started this session
- `classification` — request metadata (see Orchestration Fields below)
- `directives` — user preferences that constrain agent behavior (see Orchestration Fields)
- `decisions` — array of `{ type, description, rationale, alternatives_considered, workaround }` objects
- `delegations` — agent spawn records (see Orchestration Fields)
- `orchestrationLog` — per-batch records of parallel fan-outs (see Orchestration Fields)
- `pendingGates` — decisions awaiting human approval
- `blockers`
- `artifacts`
- `notes`
- `lessonsLearned` — array of `{ category, summary, detail, appliesTo, severity }` objects

## Session Status Values

- `active` — currently in progress (at most one per file)
- `completed` — finished successfully
- `abandoned` — started but superseded or cancelled

## Todo Status Values

- `not-started`
- `in-progress`
- `completed`

## Orchestration Fields

These fields support multi-agent orchestration workflows where a coordinator agent
delegates work to specialist sub-agents. They are optional — single-agent workflows
can omit them.

### Classification

Captures how the request was categorized for routing:

```json
{
  "type": "planning | implementation | review | architecture | ...",
  "buildPath": "code-app | power-pages | hybrid | null",
  "complexity": "simple | moderate | complex",
  "responseMode": "direct | lightweight | standard | full"
}
```

- `type` — the category of work (extensible by workflow)
- `buildPath` — the technology path (extensible; `null` if not applicable)
- `complexity` — affects how many agents are spawned and how much context they get
- `responseMode` — controls ceremony level: Direct (no spawn), Lightweight (minimal),
  Standard (full context), Full (parallel fan-out)

### Directives

User preferences captured from statements like "Always...", "Never...", "From now on...".
Directives are cumulative across sessions — carry them forward when starting a new session.

```json
{
  "directive": "Always use Fluent UI v9 Drawer for side panels",
  "capturedAt": "2026-02-23T12:05:00Z",
  "source": "user"
}
```

- `directive` — the preference, verbatim or lightly paraphrased
- `capturedAt` — ISO 8601 timestamp
- `source` — `"user"` for direct statements, `"agent"` for discovered constraints

### Delegations

Records of sub-agent spawns. Used to track what agents did, detect incomplete work on
resume, and pass prior agent outputs to downstream agents.

```json
{
  "agent": "Data Modeler",
  "task": "Design schema for task management app",
  "status": "pending | in-progress | completed",
  "result": "Proposed 5-table schema with N:1 relationships",
  "outputArtifacts": ["docs/schema-design.md"]
}
```

- `agent` — the agent name that was spawned
- `task` — what the agent was asked to do
- `status` — `"pending"` (queued), `"in-progress"` (spawned, awaiting result), `"completed"`
- `result` — summary of what the agent produced (filled after completion)
- `outputArtifacts` — file paths the agent created or modified (filled after completion)

**Enforcement:** Before spawning, persist with `status: "in-progress"`. After return,
update to `"completed"` with `result` and `outputArtifacts`. On resume, any delegation
still `"in-progress"` indicates a crash — re-spawn or ask the user.

### Immutable Decisions

Gated decisions that required human confirmation. These are a subset of `decisions`
that cannot be reversed.

```json
{
  "key": "publisher-prefix",
  "value": "contoso",
  "confirmedAt": "2026-02-23T12:10:00Z",
  "confirmedBy": "human"
}
```

- `key` — short identifier for the decision
- `value` — the confirmed choice
- `confirmedAt` — ISO 8601 timestamp
- `confirmedBy` — `"human"` for user-gated decisions, `"agent"` for auto-resolved

### Orchestration Log

Per-batch records of multi-agent fan-outs. Used for audit, debugging, and consolidation.

```json
{
  "timestamp": "2026-02-23T14:00:00Z",
  "agentsRun": ["Data Modeler", "UX Designer", "Tester"],
  "trigger": "User requested app planning",
  "outcomes": ["Schema with 5 tables proposed", "8 screens designed", "24 test cases"],
  "decisionsCaptured": 3,
  "followUpTriggered": true
}
```

- `timestamp` — when the batch was spawned
- `agentsRun` — which agents were launched in this batch
- `trigger` — what caused the fan-out
- `outcomes` — one-line summary per agent result
- `decisionsCaptured` — how many decisions were recorded from this batch
- `followUpTriggered` — whether the results led to spawning more agents

### Pending Gates

Decisions awaiting human approval. When a gate is resolved, move it to
`immutableDecisions` (if confirmed) or `decisions` (if rejected/deferred).

```json
{
  "key": "table-names",
  "proposed": "cnt_task, cnt_approval, cnt_comment",
  "alternatives": ["task, approval, comment (no prefix)"],
  "status": "pending | confirmed | rejected",
  "reason": "Why this matters — table names cannot be changed after creation"
}
```

## Session Lifecycle Rules

1. **Starting a new task:** Mark the currently active session as `completed` or
   `abandoned` first, then append a new session with a fresh `id` and set
   `activeSessionId` to match. Carry forward `directives` from the most recent
   completed session — directives are cumulative until explicitly revoked.
2. **Resuming:** Find the session matching `activeSessionId` and continue from its
   `currentPhase`. Check for `delegations` with `status: "in-progress"` — these
   indicate incomplete work from a previous run.
3. **Session IDs:** Use sequential IDs: `session-1`, `session-2`, etc.
4. **Never delete sessions.** Completed and abandoned sessions stay in the array as
   a historical record of decisions and lessons learned.
5. **Lessons learned are per-session but reviewable across sessions.** On resume,
   scan `lessonsLearned` from all prior sessions for high-severity entries.
