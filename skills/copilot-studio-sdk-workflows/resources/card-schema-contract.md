# Card Schema Contract — Prescriptive Adaptive Card Authoring

A strict, prescriptive way to author an Adaptive Card so it's deterministic and always valid. Modelled on the
`show-job-posting-card` contract. Keep the JSON in the workflow's Teams action (for real output) and/or in a
reference `.skill.md` (for the day skills render cards).

## Data source first

Query the Dataverse row, map columns → tokens, then substitute. Example (`ppa_jobrole`):

| Token | Column | Notes |
|---|---|---|
| `{{roleNumber}}` | `ppa_jobrolenumber` | Subtitle. |
| `{{title}}` | `ppa_jobtitle` | Headline. |
| `{{description}}` | `ppa_description` | Optional; truncate to 280 chars + `…`. |
| `{{numberOfHires}}` | `ppa_numberofhires` | Plain integer. |
| `{{closeDate}}` | `ppa_closedate` | Raw `YYYY-MM-DD`, don't reformat. |
| `{{status}}` | `statecode` | Map `0→Active`, `1→Inactive`, else `Unknown`. |

Resolution: match by role number (exact) or title (contains). If the row can't be found, reply one plain
sentence ("No job role matched that reference.") — don't render a card.

## The schema (v1.5)

```json
{
  "type": "AdaptiveCard",
  "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
  "version": "1.5",
  "body": [
    { "type": "TextBlock", "id": "jobTitle",  "text": "{{title}}",      "weight": "Bolder", "size": "Large", "wrap": true },
    { "type": "TextBlock", "id": "roleNumber","text": "{{roleNumber}}", "isSubtle": true, "spacing": "None", "wrap": false },
    { "type": "TextBlock", "id": "description","text": "{{description}}","wrap": true, "spacing": "Medium", "isVisible": true },
    {
      "type": "FactSet", "id": "jobFacts", "spacing": "Medium",
      "facts": [
        { "title": "Number of hires", "value": "{{numberOfHires}}" },
        { "title": "Close date",      "value": "{{closeDate}}" },
        { "title": "Status",          "value": "{{status}}" }
      ]
    }
  ],
  "actions": []
}
```

## Substitution rules

- Replace every `{{token}}`; leave no `{{...}}` in the final card.
- Missing required field → literal `Unknown` (never `N/A`/`TBD`/`--`/`null`/empty).
- `{{numberOfHires}}` = plain integer (no decimals/thousands separators).
- `{{closeDate}}` = raw `YYYY-MM-DD`.
- `{{status}}` ∈ `Active`/`Inactive`/`Unknown` — never the raw `statecode` integer.
- Optional `description` empty → set that TextBlock's `isVisible:false` and `text:""` (hide, don't blank).
- `actions` is `[]` unless the card genuinely has buttons.

## Strict rules

- Output MUST be valid JSON (parseable by `JSON.parse`).
- MUST NOT include any field not in the schema.
- MUST NOT include markdown, prose, or ```json fences.
- `version` MUST be `"1.5"`.

## What NOT to do

- ❌ Wrap the JSON in fences or add "Here is the card:".
- ❌ Ask the user for missing fields — render `Unknown`.
- ❌ Invent values (guessed dates, made-up descriptions).
- ❌ Output the raw `statecode` integer.

## Interactive cards

For buttons that return a value, add an `actions` array (e.g. `Action.Submit`) and post with the Teams *Post
adaptive card and wait for a response* action so the workflow captures the user's selection. →
[`adaptive-cards.md`](adaptive-cards.md)
