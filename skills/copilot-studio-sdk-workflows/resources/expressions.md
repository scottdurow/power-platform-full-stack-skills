# Workflow Expression Language — Cheat Sheet

Workflows use **Workflow Expression Language** (the Power Automate / Logic Apps expression functions), **not
Power Fx**. Expressions are written inside `@{ ... }` when interpolated into text, or as the raw function in
an expression field. Power Fx is unavailable on the agent surface and in workflows.

## Reading data

| Need | Expression |
|---|---|
| A trigger output field | `triggerOutputs()?['body/subject']` |
| A workflow variable | `variables('ResumeIds')` |
| A prior action's output | `outputs('Classify')?['body/category']` |
| A prior action's body field | `body('<AgentNode>')?['structuredOutput/replyHtml']` |
| Null-safe navigation | use `?[...]` (the `?` avoids errors when a segment is null) |

## Common functions

| Category | Functions |
|---|---|
| Logic | `if(cond, a, b)`, `and(...)`, `or(...)`, `not(x)`, `equals(a,b)`, `greater(a,b)`, `less(a,b)` |
| String | `concat(a,b,...)`, `toLower(s)`, `toUpper(s)`, `substring(s, start, len)`, `length(s)`, `contains(s, sub)`, `replace(s, old, new)`, `trim(s)`, `startsWith`, `endsWith` |
| Collections | `length(arr)`, `first(arr)`, `last(arr)`, `empty(x)`, `join(arr, sep)`, `split(s, sep)` |
| Date/time | `utcNow()`, `formatDateTime(dt, 'yyyy-MM-dd')`, `addDays`, `addHours` |
| Encoding | `encodeUriComponent(s)`, `base64(s)`, `json(s)`, `string(x)`, `int(x)` |

## Idioms from real workflows

**Noise filter (true = drop):**

```text
@or(
  contains(toLower(triggerOutputs()?['body/subject']), 'out of office'),
  contains(toLower(triggerOutputs()?['body/subject']), 'auto-reply'),
  equals(triggerOutputs()?['body/importance'], 'low')
)
```

**Focused Classify input (cap at 4000 chars):**

```text
concat('SUBJECT: ', triggerOutputs()?['body/subject'], '\n\nBODY:\n',
  if(greater(length(triggerOutputs()?['body/bodyPreview']), 4000),
     substring(triggerOutputs()?['body/bodyPreview'], 0, 4000),
     triggerOutputs()?['body/bodyPreview']))
```

**Do-Until exit condition (loop while AgentLoop is true):**

```text
@{not(variables('AgentLoop'))}
```

**Escalation flag from an agent's structured output:**

```text
@{equals(body('<AgentNode>')?['structuredOutput/escalateToRecruiter'], true)}
```

**Outlook deep-link to the source email:**

```text
@{concat('https://outlook.office.com/mail/<mailbox>/deeplink/read/', encodeUriComponent(triggerOutputs()?['body/id']))}
```

## Gotchas

- **`\n` in `concat`** renders as a newline in the produced string — fine for Classify input; strip if a
  connector needs single-line.
- **`?[...]` everywhere** you touch a nested body field — a missing segment otherwise throws at runtime.
- **Types matter**: compare booleans with `equals(x, true)` rather than relying on truthiness; wrap arrays
  destined for a JSON property so a single element doesn't serialize as a scalar.
- **No Power Fx**: `If()`, `Concatenate()`, `Text()`, `Lower()` etc. are Power Fx and will not work — use the
  Workflow Expression Language equivalents above.
- **Token fields can hide a stale suffix.** The Monaco dynamic-content/expression editor can append malformed
  residue — or keep a stale friendly-name expression like `@triggerBody()?['Request']` — while still showing
  **`Valid`**. If a token field behaves oddly, remove the token, **clear the entire field** until it has no
  text or children, reinsert the native dynamic-content token, and verify the **raw node input in a full run's
  Activity** — never trust the `Valid` badge alone.
