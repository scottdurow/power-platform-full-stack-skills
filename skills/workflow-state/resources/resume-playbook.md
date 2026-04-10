# Resume Playbook

Use this when a session restarts and prior context may be missing.

1. Locate the state file in `.copilot/state/`.
2. Read and validate JSON structure.
3. Find the active session via `activeSessionId`.
4. Restore task list in `manage_todo_list` from the active session's `todos`.
5. Confirm the active session's `currentPhase` and unresolved `blockers`.
6. Scan `lessonsLearned` from **all** sessions (not just the active one) — apply any
   high-severity insights to the current session before continuing.
7. Check for `delegations` with `status: "in-progress"` — these are incomplete sub-agent
   work from a crashed session. Either re-spawn the agent or ask the user how to proceed.
8. Restore `directives` — these are cumulative across sessions and must be included in
   all future sub-agent spawn prompts.
9. Re-open key artifacts from the active session's `artifacts` paths.
10. Continue execution from the next actionable step in the active session.

## Starting a New Task (state file already exists)

If you are starting a new task but the state file already has content:

1. Read the state file.
2. Mark the currently active session as `completed` or `abandoned`.
3. Append a new session with the next sequential `id` and a descriptive `label`.
4. Set `activeSessionId` to the new session's `id`.
5. Carry forward `directives` from the most recent completed session — directives
   are cumulative until the user explicitly revokes them.
6. Seed the new session's `todos` and proceed.

**Never delete, overwrite, or flatten existing sessions.**

## Failure Handling

- If file is missing: initialize a new file with an empty `sessions` array and create the first session.
- If file is invalid JSON: back it up, repair format, and continue.
- If `activeSessionId` points to a session that doesn't exist: scan sessions for one with `status: "active"`, or create a new session.
- If todo state conflicts with repo reality: reconcile and update both file + todo list.
- If `delegations` have `status: "in-progress"`: these are incomplete sub-agent spawns
  from a prior crash. Check if the agent's output artifacts exist on disk — if so, mark
  the delegation `completed` and record results. If not, re-spawn the agent or ask the user.
