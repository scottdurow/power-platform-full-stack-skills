# Limits, Quotas, Timeouts, and Boundaries

Use this reference whenever a design touches time, size, count, or rate. It consolidates every numeric boundary the other references depend on so a design can be checked against limits before it is built, not after it fails in production. Numbers are dated Microsoft-source baselines or retained tenant measurements; they are not Microsoft SLAs. Recheck the active tenant UI and re-measure before release.

## Evidence Vocabulary

- `Documented`: stated by a dated Microsoft source.
- `Measured`: a retained tenant run produced the exact value with trace or Activity evidence.
- `Derived`: a computed consequence of a documented value, such as base64 expansion.
- `Lab`: a value the lab chose deliberately, not a platform limit.

Never present a `Documented` ceiling as a guaranteed runtime budget. Design to the smaller of the documented bound and the measured behavior, and leave margin.

## The Single Most Important Limit: The Synchronous Agent-Tool Budget

An agent-called workflow tool must return within a short synchronous window. Everything about long-running work, human review, and large files is downstream of this constraint.

| Fact | Value | Evidence |
| --- | --- | --- |
| Documented workflow-action limit | 100 seconds | `Documented` |
| Caller latency before failure in a retained slow test | 120.0 seconds, then generic 5xx / HTTP 504 | `Measured` |
| Fast agent-called native Teams review success | 79.845 seconds | `Measured` |
| Agent-called direct Teams card success | 64.1 seconds | `Measured` |
| Agent tool retries on that 504 | 0 (caller did not retry) | `Measured` |

Design rule: budget agent-tool round trips to complete comfortably under 60 seconds. Never hold a synchronous agent tool open waiting for ordinary human latency or large-file transfer. Return `pending` and continue durably (pattern **P10 Timeout to Pending** in [error handling patterns](./error-handling-patterns.md)).

## Timeouts and Waiting

| Boundary | Value | Evidence | Qualification |
| --- | --- | --- | --- |
| Synchronous agent-tool response | Design under 60s; documented 100s | `Documented` / `Measured` | `Respond to the agent` with asynchronous response off |
| Native `Human review` node default timeout | `PT1H` | `Measured` | Tenant default, not a reviewer SLA |
| Native `Human review` configured `PT10S` probe | Did not compile into the webhook; request still `Waiting` after 1h16m, accepted a response after 1h21m | `Measured` | A visible ISO-8601 timeout value is not proof the runtime enforces it |
| Teams connector `Post adaptive card and wait` timeout | `PT1H` default | `Measured` | Same non-enforcement risk; inspect the compiled action |
| `Respond to the agent` async on | `202 Accepted` + `Location` header | `Documented` | Not eligible for normal agent-tool calls; polling Location is a client pattern, not conversation re-entry |
| `Upload file from URL` (OneDrive) | Reports success after ~20 seconds while transfer continues | `Documented` | Poll the destination and verify size/hash |
| OneDrive/SharePoint knowledge sync | 4 to 6 hours | `Documented` | Static uploaded-file knowledge does not update until re-uploaded |
| Authoring `Chat history` manual resume retention | 22 hours | `Documented` | Bounded authoring history, not durable end-user conversation callback |
| Monitor / analytics propagation | Minutes to hours, can be empty after a successful run | `Measured` | Treat exact Activity and maker trace as primary; Monitor as delayed aggregate |

Every waiting action needs a bounded failure contract. Do not trust a visible timeout value; inspect the compiled action and prove the real `TimedOut` path before relying on it. See [human in the loop](./human-in-the-loop.md) and [error handling](./error-handling.md).

## File Sizes

Treat every boundary separately: chat upload, text extraction, code interpreter, knowledge, connector payload, Power Automate message, Dataverse column, and channel retrieval have different contracts.

| Boundary | Limit | Evidence | Qualification |
| --- | ---: | --- | --- |
| User chat upload | 15 MB per file | `Documented` | Test whether the client means decimal or binary MB; types/channels vary |
| Chat text extraction without code interpreter | 30,000 characters total | `Documented` | With code interpreter, no documented character limit; byte limit still applies |
| Agent-chat code interpreter | 16 MB per file, max 10 files | `Documented` | CSV/XLSX primary structured formats |
| Prompt-tool code interpreter | 1 input file, 1 output file | `Documented` | No multi-turn follow-up about the upload |
| Uploaded-file knowledge | 512 MB per file | `Documented` | Max 500 knowledge sources per agent; stored in Dataverse |
| OneDrive / SharePoint (Upload files) knowledge | 512 MB per file | `Documented` | Up to 1,000 files, 50 folders, 10 nested levels per source |
| Fully integrated SharePoint retrieval | 15 MB per matched file | `Documented` | Up to 200 MB with M365 Copilot semantic grounding; without the license a separate memory boundary can cap usable files under ~7 MB |
| Copilot Studio connector payload | 5 MB public cloud; 450 KB GCC | `Documented` | Complete connector payload, not raw file bytes |
| Power Automate message | 100 MB; 1 GB with supported chunking | `Documented` | Individual connectors can be lower |
| Dataverse file column | Default 32 MB; designer max 131,072 KB (128 MB) | `Documented` | Fixed at column save; single Web API upload under 128 MB, else chunk |
| Dataverse transfer block | 4 MB or server `x-ms-chunk-size` | `Documented` | Ordered ranges + continuation token |
| Office 365 Outlook mail content | 49 MB | `Documented` | Attachment + body contribute |
| OneDrive content-returning trigger | Skips files over 50 MB | `Documented` | Use properties-only trigger + explicit content action for larger |
| Document-output Word layout | 20 MB | `Documented` | Only Word output documented; over 5 MB may need save/reopen |
| Resilient intake teaching lab document max | 256 KiB (262,144 bytes) | `Lab` | Deliberately far below the 5 MB connector envelope; not a platform limit |

### Base64 Expansion (`Derived`)

Base64 expands raw bytes to `4 * ceil(n / 3)` before JSON property names and message overhead. Consequences:

- A nominal 5,000,000-byte connector payload holds at most ~3,750,000 raw bytes before any JSON overhead.
- A 5 MiB envelope holds ~3,932,160 raw bytes before overhead.
- Start connector byte tests at 3.5 MiB or less and measure the actual serialized payload.

Never promise that a 5 MB raw file fits a 5 MB connector payload. For anything larger than a small bounded file, pass a durable identifier plus authorized retrieval URL, not inline bytes.

## Counts and Cardinality

| Boundary | Limit | Evidence |
| --- | ---: | --- |
| Knowledge sources per agent | 500 | `Documented` |
| Files per OneDrive/SharePoint knowledge source | 1,000 | `Documented` |
| Folders per knowledge source | 50 | `Documented` |
| Nested folder levels per knowledge source | 10 | `Documented` |
| Agent-chat code interpreter files | 10 | `Documented` |
| Structured-data code interpreter files | 10 | `Documented` |
| Initial knowledge picker selection | 5 or 15 (sources disagree) | `Documented` |

Inspect the active picker and record its current maximum rather than choosing one value silently.

## Rate, Capacity, and Concurrency

- Messages, capacity packs, and tenant throttling are licensing- and capacity-dependent. Confirm the tenant's Copilot Studio message capacity and Power Platform request limits with the administrator before running a 30-case latency dataset or any high-volume test.
- Dataverse `Perform a changeset request` rolls back all grouped operations when one fails; use it as the concurrency-safe write boundary. When it is unavailable in the active connector, connected concurrency tests are blocked; do not substitute an unprotected query-then-update.
- Treat retries as unsafe until the operation is idempotent. A retried non-idempotent write can duplicate an effect.

## How to Use Limits in a Design

1. Draw the byte, time, and count path before authoring.
2. For each hop, write the smaller of the documented limit and any measured behavior, with margin.
3. Mark where bytes become base64, where they enter model context, where they persist, and which identity can retrieve them.
4. If any hop approaches a limit, redesign to pass identifiers/URLs instead of inline content, or split the work across a durable boundary.
5. Add a boundary test at below / at / above every numeric limit the design relies on.
6. Record raw bytes, serialized bytes when visible, latency, and the trace/run ID for every boundary case.

## Exit Criteria

- Every limit the design depends on is labeled `Documented`, `Measured`, `Derived`, or `Lab` with an exact value.
- No agent-tool round trip is designed to exceed the synchronous budget.
- No file boundary is justified using another boundary's limit.
- Every numeric limit relied on has a below/at/above boundary test.
- Capacity, message, and request limits are confirmed with the administrator before high-volume testing.

## Current Sources

- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/requirements-quotas>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/flow-agent>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/image-input-analysis>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-code-interpreter-structured-data>
- <https://learn.microsoft.com/en-us/power-automate/limits-and-config>
- <https://learn.microsoft.com/en-us/power-apps/developer/data-platform/file-column-data>
- <https://learn.microsoft.com/en-us/connectors/commondataserviceforapps/>
