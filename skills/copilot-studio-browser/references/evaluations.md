# Agent Evaluations (Evaluate Tab)

Use this reference to create, run, review, and improve an agent with the new-experience `Evaluate` tab. Evaluations give repeatable, scored, many-case testing so you can measure quality across scenarios, track whether a change helped or hurt, and compare runs before publishing. For interactive single-case debugging use `Preview`; for published runtime traffic use `Monitor`. See [agent validation](./agent-validation.md) for how the three surfaces fit together, and [quantitative validation](./quantitative-validation.md) for deterministic measurement that evaluations alone cannot provide.

## Evidence Vocabulary and Honesty Note

- `Documented`: stated by current Microsoft Learn evaluation pages (prerelease docs, subject to change).
- `Verified`: observed directly in the tenant with retained evidence.
- `Measured`: a versioned matrix produced exact counts, scores, latency, or outcomes.
- `Unverified`: not yet confirmed in a live run; carries a test in the Live Verification Plan below.

A full create → configure → profile → run → review pass was executed live in a sandbox against a read-only knowledge agent (Zava Knowledge Specialist: no tools, one SharePoint knowledge source, Claude Sonnet 4.6). Findings from that run are labeled `Verified` and backed by retained evaluation-evidence screenshots. A later live run on a tool-using agent also `Verified` a `Fail` outcome (see [A Tool-Consent Fail](#a-tool-consent-fail-verified) below). Behaviors not yet exercised live — judge repeatability across identical reruns, a two-run comparison, the exported CSV layout, AI conversation generation, and CSV import — remain `Documented` and are owned by the Live Verification Plan. Do not present a `Documented` item as tenant-proven until its plan item is run.

## Verified Live Walkthrough

What a real run produced end to end (sandbox, read-only agent).

- **Setup**: `Evaluate` > `New evaluation` exposed three data sources — a CSV drop zone (`Max file size: 5MB`, with a `CSV` template link and a Learn link), `Quick conversation set` (`Generate 10 conversations based on the agent's description, instructions and topics`), and `Or, write some questions yourself`. `Verified`.
- **Manual case**: `Add conversations` > `Write` created a conversation row. The editor took a `Question` and an optional `Reference` (expected answer, `0/1000` character limit) and showed `1/6 question-answer pairs`, confirming the 6-turn bound; a completed single-turn case counted as `2` total messages. `Verified`.
- **Configure**: the `Configure test set` panel showed `Name` (default `Evaluate Agent`), `Data type: Conversation`, `Test method: General quality` with the exact text `Responses meet quality standards, such as relevance and completeness. Doesn't compare to expected responses.`, and `User profile` with `Manage`. `Verified`.
- **Profile gate**: `Manage` listed the signed-in account with a `Create Connection` action and `0` ready profiles. Selecting the account then `Save` (with an optional `Use these settings for all my evaluations`) bound the profile. For this no-tool agent no separate OAuth consent popup appeared. `Verified`.
- **Run**: `Evaluate` showed `Evaluation run started`, then `Preparing test cases…`, a live `Duration` timer, and a `Test cases 0/1 → 1/1` counter. A disabled `You can only run one test at a time` control confirmed a single concurrent run per agent. `Verified`.
- **Timing**: one conversation (SharePoint retrieval + Claude Sonnet 4.6 generation + `General quality` judge) took **1 minute 17 seconds**. Budget minutes, not seconds, per conversation. `Measured` (n=1).
- **Result**: overall `Score 100%` with a `Pass` badge and `Test cases 1/1`; the `Test run result` table had columns `Conversation | Total messages | General quality` with a per-case `Pass` and a result filter (`All` / `Pass (1)`). The `Evaluation summary` recorded `Score`, `Duration`, `Test cases`, `Test Set`, `Data type`, `User profile`, and `Tested by` + timestamp. `Verified`.
- **Per-case detail (not in the docs)**: opening a conversation showed the full agent response and a `Test case details` panel where `General quality: Pass` decomposed into three sub-criteria — **`Seems relevant`**, **`Seems complete`**, and **`Based on knowledge sources`** — plus a `Rate this evaluation` `Like`/`Dislike` control and the exact `Knowledge sources` id the run used. The judge surfaces grounding and the source used, but not as a deterministic per-source pass/fail. `Verified`.
- **Run history**: the `Evaluation` breadcrumb opened a landing with `Test sets` (saved, reusable; per-set `Evaluate test set` and `More options`) and `Recent results` (grid: `Name`, `Test Set`, `Tested by`, `Results` = `General quality %`). This is where multiple runs line up for comparison. `Verified`.
- **Row actions**: the summary `More` menu offered `Export test results`, `Rename test`, and `Delete test`; re-running is `Evaluate test set again`. `Verified`.

## When Evaluations Are the Right Tool

Use evaluations to answer aggregate quality questions:

- Does the agent answer acceptably across a range of expected scenarios?
- Did a configuration change improve or degrade overall response quality?
- Which category of conversations consistently scores low and needs instructions or knowledge?

Do **not** use the built-in evaluation score as a deterministic contract check. The only current test method, `General quality`, is an AI-based `Pass`/`Fail` judgment of relevance and completeness. It does not compare the response to an expected answer, and it does not assert exact tool-call cardinality, routing boundaries, forbidden calls, citations, or no-write guarantees. Keep those deterministic assertions in `Preview` plus correlated Workflow Activity and the [quantitative validation](./quantitative-validation.md) harness. Treat evaluations as a quality-regression tracker layered on top of deterministic tests, not a replacement for them.

## Key Concepts

- **Conversation**: one test case. It contains one or more user messages and, optionally, expected agent responses. Create conversations manually, generate them with AI, or upload them from CSV.
- **Evaluation (test set)**: a named collection of conversations plus a test method. You run an evaluation to produce scored results.
- **Test method**: how responses are scored. `General quality` is currently the only method: an AI assessment of relevance and completeness that does not compare against an expected answer.
- **User profile**: the authenticated identity the evaluation runs under, so the agent's tools and connections are exercised as that user.
- **Run**: one execution of an evaluation. Each run is saved separately so runs can be compared over time.

## Prerequisites and the User-Profile Gate

- An agent created and saved in the new experience. `Evaluate` acts on the saved agent.
- At least one evaluation containing at least one conversation before a run.
- An authenticated **user profile** when the agent uses tools. `Verified`: the setup probe showed the signed-in account listed only as `Create Connection` with **0 ready profiles**, and the pre-run surface required a profile before it would run a tool-using agent.

Treat evaluation-profile creation as a connection authorization gate, exactly like any other connector consent:

- Save the agent before opening the profile/connection dialog.
- Record the nonsecret connection display identity before and after authorization.
- Let the user review and complete the consent. Do not click consent on their behalf.
- The profile identity determines what the agent's tools can read and write during the run.

### A Tool-Consent Fail (Verified)

`Verified` on a tool-using agent (a Hiring Agent with the Dataverse MCP server): running a tool-using conversation **before** the evaluation's user profile had authorized that connection produced an overall **`Score 0%` / `Fail`**. Opening the case showed `Test case details` with a **`Permission required`** message and the **Dataverse MCP server in the case's Tools panel** — the response failed because the tool could not run under the unauthorized profile, not because the answer read poorly. Pre-authorizing the connection for the profile (the gate above) and re-running the same case produced a `Pass`. Lessons: complete the profile/connection authorization before scoring tool-using cases; read a `Fail` case's Tools panel and message to separate a **consent gap** (`Permission required`) from a genuine quality miss; and capture both the pre-consent `Fail` and the post-consent `Pass` when the contract needs a proven negative case.

## Safety: An Evaluation Is Side-Effecting

An evaluation runs the agent under the selected profile and can invoke every tool and connection the agent has, once per conversation turn. `Documented`+`Verified`. Before running:

- Confirm whether any reachable tool can write, send, or delete. If so, obtain approval and prefer a controlled profile, synthetic data, and nonproduction destinations, or a safe/mocked variant of the agent.
- For an agent with irreversible actions (for example, sending documents for signature), build a dedicated read-only or mocked evaluation agent rather than pointing evaluations at the production agent.
- A large generated set multiplies side effects: 25 or 50 conversations can mean 25 or 50 real tool calls. Size the set to the blast radius.

## Create an Evaluation

1. Open the saved agent and select the `Evaluate` tab.
2. Select `New evaluation`.
3. Add conversations by one of three data sources:
   - **CSV upload** (`Documented`+`Verified`): drag or browse a CSV onto the upload area. Maximum size **5 MB**. Select the `CSV` link to download a template showing the required format. Review and adjust imported conversations. Do not upload sensitive production transcripts.
   - **Quick conversation set** (`Documented`+`Verified`): generates **10** conversations from the agent's description, instructions, and topics. Review every generated case before running; generated cases are drafts, not ground truth.
   - **Write manually** (`Documented`+`Verified`): `More ways to start` > `Or, write some questions yourself`, then `Add conversations` > `Write`. Add a user question per conversation and, optionally, an expected agent response.
4. In the `Configure test set` panel on the right, set:
   - **Name** (required).
   - **Test method**: `General quality` (currently the only option, `Verified`).
   - **User profile**: select `Manage` to choose the authenticated profile that runs the tests.
5. Select `Save` to persist without running, or `Evaluate` to run immediately.

Editing later: open an existing test set from the `Evaluation` dropdown, select a conversation to edit its messages, use `Add conversations` to add more, and `Save`.

Verified setup-surface facts to reuse:

- Optional expected-answer field is labeled `Reference`. `General quality` does **not** compare against it deterministically, so a populated `Reference` is documentation for a human reviewer, not a scored assertion. `Verified`.
- Maximum observed conversation editor length was **6 question/answer pairs**. `Verified`. Design multi-turn cases within that bound or split them.
- After an initial run, larger AI-generated sets become available: `Add conversations` > `Generate 25 conversations` or `Generate 50 conversations` (10 before the first run). `Documented`.
- The docs' Configure step lists choosing an **agent version**, but the verified pre-run surface did **not** expose an agent-version control. `Documented`/`Unverified` drift; confirm against the active surface and record which version actually ran.

## Run an Evaluation

1. On the `Evaluate` tab, confirm the intended evaluation is selected in the `Evaluation` dropdown and has at least one conversation.
2. In `Configure test set`, verify the `Name` is set and the `Test method` is configured.
3. Select `Evaluate` to start. The run processes each conversation in turn and can take several minutes depending on case count. `Documented`.
4. Each run is saved separately for later comparison. `Documented`.

Re-run after a change: on the `Evaluate` tab select the evaluation, then under `Recent results` select `Evaluate test set again` (or the run icon within the test set) to start a fresh run against the current agent version. `Documented`.

## Review Results

Open `Evaluate`, and under `Recent results` select an evaluation with a prior run. `Verified` (see Verified Live Walkthrough) for the following:

- **Test run result**: a table listing each conversation with the number of user/agent messages and the general quality score. Select a conversation for details.
- **Evaluation summary**: overall roll-up with:
  - **Score**: the share of conversations that passed `General quality`.
  - **Duration**: how long the run took.
  - **Test cases**: number of conversations in the run.
  - **Data type**: only `Conversation` is available.
  - **User profile**: the identity that ran the evaluation.

Review one conversation (test case):

1. Select a conversation to expand `Test case details`.
2. Read the **User messages** sent, the **Agent responses** actually returned, and the **General quality** result (**Pass** or **Fail**), which decomposes into the sub-criteria **Seems relevant**, **Seems complete**, and **Based on knowledge sources**. The panel also shows the exact **Knowledge sources** the run used and a **Like/Dislike** control to rate the judge. `Verified`.
3. Use the failing sub-criteria and responses to locate where the agent needs work.

Compare runs to track progress:

1. On the evaluation detail page, review the list of runs with scores and timestamps.
2. Compare scores across runs to see whether a change helped or hurt.
3. Look for patterns; a category that consistently fails likely needs added instructions or knowledge.

Export for offline analysis: select `…` > `Export test results` (on the run results page or from a selected evaluation). Results download as a CSV containing all conversations, responses, and scores. `Documented`. Treat the export as data that can contain sensitive content; store and share it accordingly.

## Improve the Agent From Results

Run the loop: evaluate, read failures, change one thing, re-run the same set, compare. `Documented` remediation mapping:

- **Low general quality scores**: review and refine the agent's [instructions](./agent-authoring.md) so scope, task procedure, and answer expectations are explicit.
- **Missing or incorrect tool use**: give each tool a clear description and make the instructions state when to use it. Confirm actual invocation in `Preview` + Workflow Activity, because `General quality` does not assert tool calls.
- **Incorrect information**: verify the right knowledge sources are added, scoped, and indexed; test source-specific retrieval and citations separately per [file handling](./file-handling.md) and [agent validation](./agent-validation.md).

Discipline for a trustworthy improvement claim:

- Change one variable at a time (instructions, or a tool description, or knowledge) so a score delta is attributable.
- Keep the conversation set fixed between runs; edits to cases invalidate the comparison.
- Re-run enough times to distinguish a real change from `General quality` judge noise; a one-point move on a small set is not proof. Pair the aggregate score with the deterministic assertions in [quantitative validation](./quantitative-validation.md) before claiming an improvement.
- Record the agent version, profile identity, case-set version, run timestamps, and both scores.

## What General Quality Does and Does Not Measure

`General quality` is an LLM-judged `Pass`/`Fail` that decomposes into three per-case sub-criteria — **Seems relevant**, **Seems complete**, and **Based on knowledge sources** (grounding). `Verified`. Its boundaries:

- It ignores the `Reference`/expected answer; it is not exact-match or semantic-equality scoring. `Verified`+`Documented`.
- It surfaces the knowledge-source id used and a grounding sub-criterion, but it does not deterministically assert the *correct* source, tool, connector, or connected agent, or fail a response for using the wrong one. A response can read well and still have used the wrong source.
- It does not count tool calls, prove a forbidden call did not fire, or prove no unintended write occurred.
- As an AI judge it is nondeterministic; the same response can score differently across runs, so a single small-set delta is weak evidence.

For anything requiring an exact outcome — routing boundaries, tool cardinality, citation precision, structured-output equality, no-write guarantees, human-review timing — use `Preview` with the activity trace and correlated Workflow Activity, and the fixed-dataset harness in [quantitative validation](./quantitative-validation.md). Layer `General quality` on top for aggregate quality-regression tracking.

## Designing a Good Evaluation Set

- Cover the same contract you would in [agent validation](./agent-validation.md): happy path, ambiguous input, out-of-scope refusal, missing-authorization, correct-source, tool-selection, and neighboring cases where a tool must not run.
- Keep each conversation within the 6 Q/A-pair editor bound; split longer journeys.
- Version the set (name it with a version) and keep it stable across runs so comparisons are valid.
- Use AI generation to seed breadth, then curate: fix wrong expected behavior, remove leaked production data, and add the edge cases the generator missed.
- Populate `Reference` for human review even though it is not scored, so a reviewer can judge failing cases quickly.
- Keep the set small enough that its real tool side effects are acceptable.

## Live Verification Plan

Verified live in this session: the profile gate, run execution, the single-run constraint, per-case `Pass` with sub-criteria, knowledge-source capture, the summary fields, run timing (1:17 for one case), the `Test sets`/`Recent results` surface, and the `Export test results`/`Rename`/`Delete` menu. These items remain open; run each, label results `Verified`/`Measured`, and update this reference and memory:

1. **A `Fail` result**: only a `Pass` was observed. Run a case the judge should fail (thin or off-topic answer) and confirm the `Fail` badge, which sub-criteria fail, and the `Fail (n)` filter.
2. **Judge determinism**: run the identical set 3+ times unchanged; record score variance to quantify judge noise.
3. **Compare runs**: make one bounded instruction change, re-run the same set, and confirm `Recent results` lists both runs with scores and timestamps for comparison.
4. **Export layout**: run `Export test results` and record the exact CSV columns and whether responses, scores, sub-criteria, profile, and version are included.
5. **Generated sets**: use `Quick conversation set` (10), then `Generate 25/50` after a run; record generation time and how much curation the cases needed.
6. **CSV import**: download the template, import at a small size and near 5 MB; record accepted format and the over-limit error.
7. **Side-effect proof**: on an agent with one controlled tool, confirm in Workflow Activity how many real tool calls a run produced per conversation, and whether the profile consent shows an OAuth popup.
8. **Agent-version drift**: the docs' Configure step lists an agent-version selector; the live pre-run surface did not show one. Confirm whether it appears and which version a run used.

## Exit Criteria

- The evaluation set is named/versioned, curated, and within the editor bounds.
- The user profile identity and its read/write scope are recorded, and side-effect risk is approved.
- At least one run is complete with an overall score, duration, test-case count, and per-conversation `Pass`/`Fail` captured.
- Deterministic assertions (routing, tool cardinality, forbidden calls, no-write, citations) are covered in `Preview` + Activity, not assumed from the quality score.
- Improvement claims change one variable, keep the set fixed, account for judge noise, and cite both the score delta and the deterministic evidence.
- Any behavior still labeled `Documented`/`Unverified` has a Live Verification Plan item owning it.

## Current Sources

- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/analytics-agent-evaluation-intro>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/analytics-agent-evaluation-create>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/analytics-agent-evaluation-results>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/analytics-agent-evaluation-view>
