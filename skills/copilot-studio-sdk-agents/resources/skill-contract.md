# Skill Contract — Structure of a Copilot Studio Agent Skill

The proven anatomy of a `.skill.md`, distilled from `application-intake`, `general-hiring-inquiry`, and
`show-job-posting-card`.

## Frontmatter

> **Scope:** these are **Dataverse `skill`-table import requirements** — they apply to `.skill.md` files you
> push to a Copilot Studio agent, not to VS Code agent skills.

```yaml
---
name: <lowercase-letters-numbers-hyphens-only>
description: >-
  <what it does> Use when <concrete triggers incl. verbatim user phrases>. Do NOT use for
  <the neighbouring case> — those belong to the <sibling-skill> skill.
---
```

### Naming rule (`name`)

The `name` value must use **only lowercase letters, numbers, and hyphens**, and **cannot start or end with a
hyphen**. No spaces, underscores, uppercase, or other punctuation. It must match the Dataverse `skill.name`
column exactly.

| Example | Valid? |
|---|---|
| `application-intake` | ✅ |
| `show-job-posting-card` | ✅ |
| `Application_Intake` | ❌ uppercase + underscore |
| `-intake` / `intake-` | ❌ leading/trailing hyphen |
| `intake card` | ❌ space |

### YAML-frontmatter safety (every value, not just `description`)

YAML frontmatter values that contain any of these indicator characters —
`:` `#` `[` `]` `{` `}` `,` `>` `|` `*` `&` `!` `%` `@` `` ` `` — **must be quoted or use a block scalar**,
or the frontmatter fails to parse. The `description` almost always contains several of them.

- **Folded block scalar `>-` (preferred)** — no inner escaping needed, stays readable, joins wrapped lines
  with spaces:

  ```yaml
  description: >-
    Render a job role as an Adaptive Card. Use when the user asks to view or preview a single role
    (e.g. "show job role JR-00042"). Do NOT use for lists of multiple roles.
  ```

- **Double-quoted** — works too, but you must escape inner `"` as `\"`:

  ```yaml
  description: "Render a job role as an Adaptive Card. Use when the user says \"show the card\"."
  ```

- The trap is a **bare** scalar: `description: Do X: then Y` breaks on the `:` (colon-space); a value that
  **starts** with `@`, `*`, `&`, `!`, `%`, `` ` ``, `[`, `{`, `>`, `|`, `#` also breaks. Prefer `>-` and stop
  worrying about which character is where.

### Description content rules

The `description` is the **entire routing signal** (no trigger phrases exist). Rules that make routing crisp:

- Lead with the *action* in plain terms ("Process a job application — read the resume, dedupe…").
- Add an explicit **Use when** with real phrasings a user/agent would say.
- Add an explicit **Do NOT use for**, naming the sibling skill that owns the excluded case. This is what
  prevents two skills fighting over one request.

## Body sections (recommended order)

1. **Title + one-paragraph purpose** — what the skill produces and its temperament ("deterministic and
   conservative; never invents identifiers; never creates duplicates").
2. **Inputs** — the exact JSON envelope the calling agent/workflow passes. Enumerate *exactly* the keys,
   with a table of type + purpose. State that any other key is an outdated contract to ignore.

   ```json
   { "HiringManagerInstructions": "", "ResumeIds": ["<guid>", "<guid>"] }
   ```

3. **Trust boundaries** — which inputs are trusted vs untrusted. → [`trust-boundaries.md`](trust-boundaries.md)
4. **Data model** — tables, logical names (singular), publisher prefix, auto-number columns, key columns,
   and the **MCP wire-format** note. → [dataverse-mcp-wire-format.md](dataverse-mcp-wire-format.md)
5. **Algorithm** — numbered steps, run in order, "no parallel" where ordering matters. Each step says exactly
   which tool to call, with what shape, and what to capture. Include a **Step 0 override/recovery** path if a
   human can feed corrections back in (see the human-in-the-loop pattern).
6. **Output contract** — the structured output keys + exhaustive reply templates. → [`output-contract.md`](output-contract.md)
7. **Strict rules / What NOT to do** — a bulleted deny-list (no markdown fences, no invented values, no extra
   template suffixes, render `Unknown` for missing data, etc.).
8. **Examples** — at least one happy-path and one edge-case (missing data), showing exact expected output.

## Determinism patterns that pay off

- **"Pick exactly ONE template; do not mix or improvise."** Enumerate every template and forbid new wording,
  because the subject/body reaches an end user.
- **Render `Unknown` for missing required fields**, never `N/A`/`TBD`/`null`/empty, and never ask the user.
- **Per-item loops handle failures independently** — a single item's failure records a status and continues;
  only a *tool-not-configured* class of failure stops the loop and escalates.
- **Compound/computed primary keys** — when a primary-name column isn't an auto-number, compute it
  deterministically (e.g. `<JobRoleNumber><ResumeNumber>`) so re-runs don't collide, and back it with a
  dedupe read.

## Human-in-the-loop (HITL) instructions

If the agent hosting the skill has **Human Approvals** enabled on its workflow Agent node (or otherwise
exposes a HITL / "ask a human" tool), the skill's instructions **must be specific about *when* to use it and
*what* to ask** — the tool dynamically generates the fields the person answers, so vague guidance makes the
agent over-ask (interrupts for things it could derive) or under-ask (proceeds on a bad guess).

- State the **exact triggers**: e.g. *"Invoke the human approval tool ONLY when (a) two candidate records
  match the same email, or (b) a required field is still missing after checking the resume and cover letter."*
- Ask for **only the missing field(s)**, nothing derivable.
- Treat the returned answers as **trusted** input (same boundary as the envelope). → [`trust-boundaries.md`](trust-boundaries.md)
- This is the native alternative to the workflow Do-Until loop. → [human-in-loop.md](../../copilot-studio-sdk-workflows/resources/human-in-loop.md)

## Progressive disclosure inside a skill

Long skills stay maintainable by pushing detail into clearly-labelled sub-sections the model reads only when
that branch runs (Step 0 override templates, per-outcome reply templates, legacy-data handling). Keep the
top of the skill a short, scannable spine; put the exhaustive templates and edge-case tables lower down.

## Review checklist

- [ ] `name` is lowercase letters/numbers/hyphens only, with no leading or trailing hyphen.
- [ ] Every frontmatter value with a YAML indicator character (`:` `#` `,` `@` `[` `]` `{` `}` `>` `|` `*` `&` `!` `%` `` ` ``) is quoted or a block scalar (`description` is almost always one).
- [ ] `description` has *what* + *Use when* + *Do NOT use for (sibling)*.
- [ ] Inputs enumerate the exact envelope keys and reject unknown keys.
- [ ] Trust boundaries separate the trusted envelope from all read content.
- [ ] Every Dataverse call uses the MCP wire-format (lookup-object; logical names).
- [ ] Output is a fixed JSON shape with an exhaustive template set.
- [ ] All writes are idempotent (dedupe-or-create).
- [ ] Examples cover happy-path **and** missing-data.
- [ ] If HITL/Human Approvals is used, the instructions state exactly *when* to ask and *what* fields to request.
