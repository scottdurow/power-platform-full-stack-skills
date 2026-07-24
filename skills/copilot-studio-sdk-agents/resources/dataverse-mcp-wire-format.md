# Dataverse MCP Tools — Wire-Format Reference

Exact shapes for `read_query`, `create_record`, and `update_record` as called from a Copilot Studio agent
skill, plus an error decoder. These tools do **not** speak OData — the two differences below cause almost
every failure.

## read_query

Filter with **logical column names**. Never use the OData `_<lookup>_value` form. Use SQL `JOIN` for
cross-table reads (not `$expand`).

```sql
-- Single table, logical names:
read_query ppa_resume
  select ppa_resumeid, ppa_resumenumber, ppa_sourceemailaddress, ppa_coverletter,
         ppa_emailmessageid, ppa_attachmentid
  where ppa_resumeid in (@ResumeIds)

-- Lookup filter uses the logical name, NOT _ppa_jobrole_value:
SELECT ppa_jobapplicationid, ppa_applicationnumber
FROM   ppa_jobapplication
WHERE  ppa_candidate = '<candidate-guid>'
  AND  ppa_jobrole   = '<jobrole-guid>'

-- Active rows: filter the system statecode (many tables have no custom status column):
read_query ppa_jobrole where statecode = 0
```

## create_record

Scalar columns are plain key/values. **Lookups use the lookup-object form:**

```json
create_record ppa_jobapplication {
  "ppa_applicationnumber": "J1002R01027",
  "ppa_applicationdate":   "2026-07-09",
  "ppa_candidate": { "relatedTable": "ppa_candidate", "name": "Priya Sharma",        "recordId": "<candidate-guid>" },
  "ppa_jobrole":   { "relatedTable": "ppa_jobrole",   "name": "Senior Product Manager","recordId": "<jobrole-guid>" },
  "ppa_resume":    { "relatedTable": "ppa_resume",    "name": "Priya Sharma — 2026-07-09","recordId": "<resume-guid>" }
}
```

- `relatedTable` = the **logical name** of the target table (singular).
- `name` = the target row's **primary-name** value (human-readable).
- `recordId` = the target row **GUID**.
- Omit auto-number columns and file columns entirely.

## update_record

Same lookup-object form; identify the row by `record_id`:

```json
update_record ppa_resume (record_id = "<resume-guid>") with {
  "ppa_resumetitle": "Priya Sharma — 2026-07-09",
  "ppa_uploaddate":  "2026-07-09",
  "ppa_summary":     "Senior PM, 8 yrs, model-driven apps and Power Automate.",
  "ppa_candidate":   { "relatedTable": "ppa_candidate", "name": "Priya Sharma", "recordId": "<candidate-guid>" }
}
```

- Do **not** include auto-number columns, file columns, or caller-populated columns you only *read*.

## Error decoder

| Error | Cause | Fix |
|---|---|---|
| `Attribute 'ppa_candidate@odata.bind' not found` | Used the OData `@odata.bind` form for a lookup. | Use the lookup-object form `{relatedTable,name,recordId}`. |
| Attribute-not-found on a `read_query` filter | Used `_ppa_jobrole_value` instead of the logical name. | Filter on `ppa_jobrole`. |
| `0x80040217 … Does Not Exist` (HTTP 404) | The `recordId` GUID doesn't exist — often a **hallucinated** but well-formed GUID passed by the agent. | Don't trust agent-supplied GUIDs; `read_query` to resolve the real row first, then mutate. |
| Attribute `xxx` not found on create/update | Wrong column logical name, or writing an auto-number/file column. | Check the logical name; drop server-generated/file columns. |
| Duplicate rows appearing | Missing dedupe read, or `create_record` on a table whose rows already exist. | Dedupe-or-create; `update_record` pre-existing rows. |
| Cross-table filter returns nothing | Tried `$expand`-style navigation. | Use a SQL `JOIN`. |

## Idempotency recipes

**Dedupe-or-create a Candidate:**

```text
key = candidateEmail (strong) else candidateName (weak)
read_query ppa_candidate where <key> = @value
  0 rows  -> create_record (capture id + number), created = true
  1 row   -> reuse, created = false
  weak key + ≥1 row, or strong key + ≥2 rows -> ESCALATE (never pick one)
```

**One Application per (Candidate, JobRole):**

```text
read_query ppa_jobapplication where ppa_candidate = @cid and ppa_jobrole = @jid
  row exists -> record {status:'AlreadyApplied', id:<stored value verbatim>}, skip create
  none       -> create_record with a computed compound ppa_applicationnumber
```
