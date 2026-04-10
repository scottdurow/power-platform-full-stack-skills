# Spawn Templates

Every `runSubagent` call from an orchestrator agent MUST use a structured prompt. This
ensures consistent sub-agent behavior regardless of which agent is spawned. The
orchestrator fills in each field from the state file — sub-agents should never need to
find their own context.

## Standard Spawn Template

Use for Standard and Full response mode spawns:

```
You are the {Agent Name} on this project.

PROJECT CONTEXT:
- Build path: {code-app | power-pages | hybrid}
- Current phase: {currentPhase from active session}
- State file: .copilot/state/consultant.json (session: {activeSessionId})

DECISIONS MADE SO FAR:
{list immutableDecisions from state, e.g.:
- Publisher prefix: contoso (confirmed by user)
- Solution name: contoso_taskmanager (confirmed by user)
- Table names: cnt_task, cnt_approval (confirmed by user)
Or "No decisions recorded yet."}

PRIOR AGENT OUTPUTS (relevant to your task):
{summaries from completed delegations that this agent needs, e.g.:
- Data Modeler produced schema: 5 tables (cnt_task, cnt_approval, cnt_comment, cnt_category, cnt_attachment)
  with N:1 relationships. Schema file at docs/schema-design.md
- Solution Architect recommended REST API pattern with 3 Custom APIs
Or "No prior agent outputs for this task."}

RELEVANT SKILLS (read before starting):
{list of skill paths relevant to this task, e.g.:
- skills/ioc-development-pattern/SKILL.md
- skills/ui-fluentui-react/SKILL.md}

USER DIRECTIVES (respect these preferences):
{list captured directives from state file, or "None captured yet."}

LESSONS LEARNED (from prior sessions — avoid these pitfalls):
{high-severity entries from lessonsLearned across all sessions, e.g.:
- [platform-quirk] Dataverse date-only columns shift by one day with negative UTC offset
- [pattern-to-avoid] Never use client-side read-check-write for capacity fields
Or "No lessons recorded yet."}

AVAILABLE TOOLS:
{list MCP tool prefixes detected in this session, e.g.:
- azure-mcp/* — Azure resource management
- playwright/* — Browser automation
Or "Standard tools only — no MCP servers detected."}

INPUT ARTIFACTS:
{list exact file paths to review/modify}

TASK:
{specific task description with acceptance criteria}

AFTER WORK — Report back to the Consultant with:
1. What you did and what files you created or modified.
2. Decisions you made and why — the Consultant will record these in state.
3. Anything that surprised you or that future agents should know (lessons learned).
4. Any blockers or issues you couldn't resolve.
5. If your output feeds into another agent's work, explicitly describe what they need
   from you (e.g., "The Developer needs the schema at docs/schema-design.md and the
   state transition maps for each status column").

OUTPUT: Report outcomes in human terms. End with a plain text summary after all tool calls.
```

## Lightweight Spawn Template

Use for Lightweight response mode — skip full context but still include active decisions:

```
You are the {Agent Name}.

KEY DECISIONS (respect these):
{list any immutableDecisions from state, or omit if none}

TASK: {specific task description}
TARGET FILE(S): {exact file path(s)}

Do the work. Keep it focused. Report what you changed and any decisions you made.
```

## Template Field Reference

| Field | Source | When to Include |
|---|---|---|
| `DECISIONS MADE SO FAR` | `immutableDecisions` from active session | Standard + Full |
| `PRIOR AGENT OUTPUTS` | `delegations[].result` where status = completed | Standard + Full (only relevant ones) |
| `RELEVANT SKILLS` | Skill reference table in Consultant | Standard + Full |
| `USER DIRECTIVES` | `directives` from active session | Standard + Full |
| `LESSONS LEARNED` | `lessonsLearned` across ALL sessions, severity = high | Standard + Full |
| `AVAILABLE TOOLS` | MCP tool prefixes detected at session start | Standard + Full |
| `KEY DECISIONS` | `immutableDecisions` (compact list) | Lightweight only |
