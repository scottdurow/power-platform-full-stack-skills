# After Agent Work Protocol

Follow this protocol after each batch of sub-agent work completes. This enforces
workflow-state Gates B and G.

## Post-Completion Steps

1. **Update delegation in state** (Gate G) — mark the delegation as `completed`, record
   a `result` summary, and list `outputArtifacts` (file paths the agent created/modified).
   Persist to the state file immediately.

2. **Capture decisions** — if the agent made choices that affect other agents' work,
   add them to the session's `immutableDecisions` (if gated) or note them in the
   delegation result.

3. **Capture learnings** — if the agent reported a reusable pattern, platform quirk, or
   lesson learned, add it to `lessonsLearned` in the active session with appropriate
   category and severity.

4. **Update todos** (Gate B) — mark the completed todo in `manage_todo_list` AND sync
   the state file's `todos` array in the same step. Drift between in-memory todos and
   state file is a defect.

5. **Present compact results** — show the user a one-line summary per agent:

   ```
   🏗️ Solution Architect — proposed REST API with 4 endpoints
   🧪 Tester — wrote 12 test cases covering auth + CRUD flows
   📋 Developer — implemented service layer with IoC pattern
   ```

6. **Chain follow-ups with context** — if results unblock more work, launch follow-up
   agents NOW. When doing so, include the just-completed agent's output in the new
   spawn prompt's `PRIOR AGENT OUTPUTS` section. For example, after Data Modeler finishes,
   pass the schema summary into the Developer's spawn prompt.

7. **Capture constraints from agent output** — if an agent discovered a platform limitation
   (e.g., "Dataverse doesn't support this operation"), add it to `lessonsLearned` and
   include it in future spawn prompts so other agents don't repeat the same mistake.

## Consolidation Step (Full Mode Only)

After a Full mode fan-out with 3+ agents, run a consolidation pass before presenting
to the user:

1. **Cross-reference outputs** — check for contradictions or overlapping decisions between
   agents. If the Data Modeler proposed a schema that contradicts the Solution Architect's
   recommendation, flag it rather than silently picking one.

2. **Merge decisions** — collect all decisions from all agents into the session's state.
   Deduplicate — if two agents independently decided the same thing, record it once.

3. **Update session state** — write a consolidated `orchestrationLog` entry:

   ```json
   {
     "timestamp": "ISO timestamp",
     "agentsRun": ["Data Modeler", "UX Designer", "Tester"],
     "trigger": "User requested app planning",
     "outcomes": ["Schema with 5 tables proposed", "8 screens designed", "24 test cases"],
     "decisionsCaptured": 3,
     "followUpTriggered": true
   }
   ```

4. **Present unified results** — assemble a coherent summary that reads as one plan, not
   three separate reports. Raw agent outputs go only to state/logs, not to the user.
