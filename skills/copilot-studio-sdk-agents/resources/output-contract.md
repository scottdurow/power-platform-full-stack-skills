# Output Contract — Structured Output, Reply Templates, Idempotency

A skill that feeds a workflow must return a **fixed, parseable shape** and **candidate-safe reply text** —
never free-form prose. This is what lets the calling workflow bind `structuredOutput/...` fields reliably.
→ [agent-nodes.md](../../copilot-studio-sdk-workflows/resources/agent-nodes.md)

## Structured output

Declare the exact keys the workflow will read. Example from the hiring intake skill:

| Key | Type | Meaning |
|---|---|---|
| `escalateToRecruiter` | boolean | Whether the workflow should hand off to a human. |
| `summary` | string | Internal, reviewer-facing status (may reveal record numbers). |
| `replySubject` | string | Candidate-facing email subject (≤120 chars, no `Re:`/`Fwd:`, no emoji). |
| `replyHtml` | string | Candidate-facing email body (restricted HTML). |

The workflow then binds each field, e.g.
`@{body('<AgentNode>')?['structuredOutput/replyHtml']}`.

## Exhaustive reply templates

**Enumerate every template and forbid improvisation.** These strings reach an end user, so drift is a bug.

- "Pick exactly ONE of the templates below based on outcome — do NOT invent new wording, do NOT mix
  templates, do NOT add or remove paragraphs."
- Define one template per outcome: happy path, no-match, escalation/holding reply, and (if you have an
  override channel) an instruction-driven reply.
- Constrain the subject to an **exhaustive** set of forms; forbid ad-hoc suffixes like `— requires recruiter
  review` or `— error` (they're candidate-facing).

## Restrict the HTML

For any candidate-facing HTML reply, whitelist the tags: e.g. `<p>`, `<ul>`, `<li>`, `<strong>`. No CSS, no
images, no links, no GUIDs/record numbers in the candidate-facing template (record numbers belong only in
the internal `summary`, and only when not escalating).

## Missing data

- Render the literal `Unknown` for a missing required field — never `N/A`, `TBD`, `--`, `null`, or empty.
- Never ask the user to fill a gap; never invent a value (no guessed dates, no fabricated descriptions).

## Idempotency (every write)

Skills run more than once (retries, re-processing). Make writes safe to repeat:

- **Dedupe-or-create**: read by a stable key first; create only on zero rows; reuse on one row; **escalate**
  on an ambiguous match (≥2 rows, or a weak name-only match) — never silently pick one.
- **One record per logical key**: e.g. never create a second Application for an existing `(Candidate,
  JobRole)` pair. Record the existing id as `AlreadyApplied` instead.
- **Deterministic primary keys**: when the primary-name column is skill-written (not an auto-number),
  compute it deterministically so re-runs produce the same value, and back it with the dedupe read.
- **Preserve legacy values verbatim**: if older rows have odd key formats, store/echo them exactly — don't
  "fix" or re-write them, and don't use words like "corrupted" in candidate-facing text.

## Per-item loop outcomes

When a step loops over items (roles, resumes), handle each independently:

| Single-item outcome | Record as | Continue loop? | Escalate? |
|---|---|---|---|
| Create succeeds | `{status:'Created', id:'<key>'}` | yes | no |
| Dedupe found existing | `{status:'AlreadyApplied', id:'<as stored>'}` | yes | no |
| Create returns an error | `{status:'FailedToCreate', error:'<short>'}` | yes | **no** |
| Required tool missing from palette | mark remaining items failed | **stop** | **yes** |

Do not retry a create with a different key; do not update an existing record to "repair" it.
