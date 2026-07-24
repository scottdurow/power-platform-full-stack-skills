# Classify Router Pattern

The **Classify** node is the heart of an intent-routing workflow. It replaces the classic Switch: instead of
reading a category and branching, Classify draws **one branch per category directly on the canvas**, plus an
auto-created **Default** branch (rendered as the `Other` pill).

## Configure

| Field | Value / notes |
|---|---|
| **Connection** | The Copilot Studio connection (green-dot author identity). |
| **Input to classify** | Reference a prepared **Variable** (recommended) via the `fx`/dynamic-content picker, or drop a `concat(...)` inline. |
| **Model** | Own dropdown, **default `GPT-4o mini`** — independent of the agent's main model. Keep it unless eval shows misclassification (cost/latency win). |

## Categories

- Add **2+ named categories**. The designer auto-creates the **Default** branch — do **not** add it manually.
- The **category description is the only per-category config** — there are no per-category example phrases.
  Write each description as a crisp definition of what belongs (and, implicitly, what doesn't).

Example (email triage):

```text
GeneralHiringInquiry:
The email is a question, comment, or status request about the hiring process itself... They are NOT
submitting a resume or applying right now. Treat ambiguous "I'm interested in working with you" messages
with no attached resume as this class.

ApplicationSubmission:
The email is a job application. It contains a resume/CV as a file attachment (PDF, DOCX) AND a cover-letter
style message... classify as ApplicationSubmission even if the cover letter is short. Forwarded resumes from
a recruiter also belong here.
```

## Examples (one global list)

- Add ~15 `(text → expected category)` pairs via **+ Add example** in the *Examples* section.
- It's a **single global list** (not per-category). Mix all categories and phrasings: one-liners,
  multi-paragraph, formal, casual, forwarded. Leave the *expected* blank on examples that should fall to
  **Default**.
- Diverse examples raise accuracy for **every** category at once.

## Build a focused input

There's no Compose node — prepare the input with a **Variable** node before Classify. Strip/limit the body so
Classify sees focused text:

```text
concat(
  'SUBJECT: ', triggerOutputs()?['body/subject'], '\n\nBODY:\n',
  if(
    greater(length(triggerOutputs()?['body/bodyPreview']), 4000),
    substring(triggerOutputs()?['body/bodyPreview'], 0, 4000),
    triggerOutputs()?['body/bodyPreview']
  )
)
```

## Wire the branches

- Each category **pill** on the Classify node has a `+` below it — click it to add the first node of that
  branch. The **branches are the routing**; you never read `classifiedIntent`/`confidence` from a Switch.
- Typical shape: Category 1 pill → Agent node → Reply; Category 2 pill → Agent node → Reply; `Other` pill →
  Function (fallback HTML) → Reply.

## Test before wiring downstream

Use the node's **Test** tab to paste each example and confirm it lands on the expected branch *before* you
build the branches out. Misroutes are cheapest to fix at the Classify node.

## Noise filter first

Put an **If/Else** *before* Classify to drop machine mail so you never auto-reply to it:

```text
@or(
  contains(toLower(triggerOutputs()?['body/subject']), 'out of office'),
  contains(toLower(triggerOutputs()?['body/subject']), 'auto-reply'),
  contains(toLower(triggerOutputs()?['body/subject']), 'undeliverable'),
  equals(triggerOutputs()?['body/importance'], 'low')
)
```

True = noise → route to a no-op End; False → continue to the Classify input variable.
