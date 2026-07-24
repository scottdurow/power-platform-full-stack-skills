# Human-in-the-Loop (HITL) in a Workflow

When an agent might need a human to unblock it (missing data, an ambiguous match, an approval, an
out-of-scope request), there are two ways to bring a person into the loop. Prefer **Option A** (native,
agent-driven) unless you specifically need workflow-level looping.

## First: is the workflow called by an agent as a tool? Then HITL is on a synchronous deadline

If the workflow that contains the HITL step is invoked **by an agent as a tool** (the "When an agent calls the
workflow" trigger), the *entire* review must complete inside the agent's **synchronous** call window. The
documented Power Automate action limit is **~100 seconds**; design well under it.

- **Dated observation** (preview tenant — re-verify): a Teams review that returned at **120.0 s** surfaced a
  generic 5xx / **HTTP 504** to the caller and the agent correctly did **not** retry; a **79.9 s** response
  succeeded. When a reviewer answered after **3 m 6 s**, the Human review itself completed, but
  `Respond to the agent` failed because the caller's connection had already closed.
- **Rule:** never hold an agent-called tool open for ordinary human latency. If a human response can exceed the
  budget, return **`pending` / `escalated` immediately** and resume the work durably (a later turn, a
  recurrence, or a callback) — the *Timeout-to-Pending* pattern — instead of blocking the caller.
- This deadline is **specific to the agent-calls-the-workflow-as-a-tool path.** A workflow started by a
  connector event, recurrence, or manual trigger **waits asynchronously** and is not bound by the caller
  window — Options A and B below both apply there without the 100 s ceiling.

## Option A — Human Approvals on the Agent node (native, dynamic fields)

Add the agent to the workflow as an **Agent node** and toggle **Human Approvals** on. This behaves like the
standalone **Human review / Human Approvals** node, but instead of a fixed form it lets the **agent
dynamically generate the data fields the person must answer** — the agent decides *what* to ask based on what
it's missing, pauses the run, collects the human's answers, and continues with them in the same run.

- **The agent's instructions must be specific about *when* to use the HITL tool.** The toggle exposes an
  "ask a human" capability to the orchestrator; without precise instructions the agent over-asks (interrupts
  for things it could resolve) or under-asks (proceeds on a bad guess). Spell out the exact triggers and what
  to request — e.g. *"Use the human approval tool ONLY when (a) the candidate's identity is ambiguous (two
  matching records) or (b) a required field is still missing after checking the resume and cover letter. Ask
  for exactly the missing field(s), nothing derivable."* →
  [skill-contract.md](../../copilot-studio-sdk-agents/resources/skill-contract.md)
- **Dynamic fields** — the agent names the fields it needs; the person fills them inline; the answers return
  to the agent as **trusted** input (same boundary as the envelope, not untrusted content). →
  [trust-boundaries.md](../../copilot-studio-sdk-agents/resources/trust-boundaries.md)
- **Use when** the human's job is to *supply data or approve* mid-task and the agent can then finish in the
  same run — no external branching needed.

## Option B — The Do-Until retry-with-advice loop

Use this when recovery must be **orchestrated by the workflow** (re-classify, re-route, send a holding reply
between attempts) rather than handled inside a single agent turn. Wrap the agent call in a **Do-Until loop**
that re-invokes the agent with the human's answer — a recoverable loop with no infinite-loop risk.

### Shape

```
Initialize variables:
  AgentLoop           Boolean  = true      (loop continues while this stays true-ish)
  Summary             String   = ''
  ReplyHtml           String   = ''
  ReplySubject        String   = ''
  Escalate            Boolean  = false
  HiringManagerAdvice String   = ''        (the recovery channel — empty on first pass)
  ResumeIds           Array    = []

Do-Until  (Condition: @{not(variables('AgentLoop'))}, Count: 3, Timeout: PT1H)
  ├─ Classify              (include HiringManagerAdvice in the input so the human's steer is seen)
  ├─ [branch] Agent node   (loads its Dataverse-stored skill; receives HiringManagerAdvice as an envelope input)
  ├─ Set variables from    body('<Agent>')?['structuredOutput/...']  (Escalate, Summary, Reply*, ...)
  └─ If Escalate:
        Human review  →  capture the reviewer's reply into HiringManagerAdvice, keep AgentLoop = true
     Else:
        set AgentLoop = false   (exit)
After the loop → Reply to email (V3) using ReplySubject / ReplyHtml
```

### Why it works

- **Bounded**: the Do-Until has a **Count** cap (e.g. 3) and a **Timeout** (e.g. `PT1H`) — it can never spin
  forever even if the agent keeps escalating.
- **The advice is an envelope input, not read content.** The reviewer's answer is passed to the agent as a
  **trusted** `HiringManagerInstructions`-style field, distinct from the untrusted email/PDF content the
  skill also reads. This is the *only* legitimate mid-flow override channel. →
  [trust-boundaries.md](../../copilot-studio-sdk-agents/resources/trust-boundaries.md)
- **Anti-loop default in the skill:** when advice is present, the skill defaults `escalateToRecruiter = false`
  and must not re-escalate with the *same* reason that triggered the original escalation — otherwise the
  human's answer would just bounce back. The skill maps the advice to one of a small set of outcomes
  ("send this specific reply", "use this missing datum then proceed", "proceed anyway"). →
  [output-contract.md](../../copilot-studio-sdk-agents/resources/output-contract.md)

### Binding escalation from the agent

```text
Escalate     = @{equals(body('<Agent>')?['structuredOutput/escalateToRecruiter'], true)}
Summary      = @{body('<Agent>')?['structuredOutput/summary']}
ReplySubject = @{body('<Agent>')?['structuredOutput/replySubject']}
ReplyHtml    = @{body('<Agent>')?['structuredOutput/replyHtml']}
```

The `summary` is reviewer-facing (may include record numbers); the `reply*` fields are the candidate-facing
message sent only when *not* escalating (or a neutral holding reply when escalating).

### Alternatives

- For a simple *ask-and-continue* mid-task, prefer **Option A** — the Agent node's **Human Approvals** toggle
  — over a standalone Human review node; the agent asks for exactly the fields it needs.
- For a fixed approval form (no re-invoke), a single **Human review** node after the agent is enough — no loop.
- For fully deterministic recovery (no human), replace the Human review branch with logic that fills the
  missing datum and flips `AgentLoop = false`.
