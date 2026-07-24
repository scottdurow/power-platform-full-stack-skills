# File Input, Processing, and Output

Use this reference when an agent or workflow accepts, analyzes, transforms, retrieves, stores, or returns a file. Treat each boundary separately: chat upload, model analysis, code interpreter, sandbox filesystem, tool payload, workflow message, connector operation, durable storage, and end-user download have different contracts and limits.

The values below are dated Microsoft-source baselines. They are not Microsoft SLAs or proof of current tenant behavior. Recheck the active UI and run the bounded matrix for every boundary used by the design.

## Evidence Vocabulary

- `Documented`: stated by a dated Microsoft source.
- `Catalog`: a control, type, action, or connection is visible.
- `Configured`: saved state was reopened and inspected.
- `Executed`: one bounded case completed with trace or Activity evidence.
- `Measured`: a versioned matrix produced exact byte counts, latency, and output assertions.

Do not call a feature supported merely because its picker entry exists. Do not use one file boundary as evidence for another.

## Choose the File Contract

| Requirement | Preferred contract | Reason |
| --- | --- | --- |
| User asks a question about a transient file | Chat attachment | Conversation-scoped input without creating a durable knowledge source |
| User uploads structured data for calculations | Chat attachment plus code interpreter | Python-backed analysis, joins, tables, and charts |
| Agent repeatedly searches approved static documents | Uploaded-file knowledge | Dataverse-indexed retrieval across conversations |
| Agent repeatedly searches live user-authorized files | OneDrive or SharePoint knowledge | Synchronization and permission checks under user identity |
| Workflow moves a small file to a connector | `{ name, contentBytes }` or native binary field | Deterministic byte transfer without inserting data into model prose |
| Workflow or agent handles a file larger than its message envelope | Durable store plus stable ID or authorized URL | Avoid base64 expansion and conversation/tool payload limits |
| Prompt generates a Word document inside a workflow | Document output bytes to a storage action | The workflow can consume `Document Output Content Bytes` directly |
| An agent must hand a generated document to a user | Workflow stores bytes and returns an authorized download URL | Document bytes are not exposed directly as an Agent node output |
| Agent sandbox generates a transient artifact | Chat attachment, then independently download and hash | Proves actual output delivery without implying durable storage |
| Calling workflow needs deterministic fields | Structured or custom JSON output | New-experience Agent nodes expose text or object fields, not a documented binary output |

If multiple boundaries are involved, draw the byte path before authoring. Record where bytes become base64, where they become model context, where they are persisted, and which identity can retrieve them.

## Dated Limit Matrix

| Boundary | Documented limit | Important qualification |
| --- | ---: | --- |
| User chat upload | 15 MB per file | Test whether the active client interprets MB as decimal or binary; supported types and channels vary |
| Chat text extraction without code interpreter | 30,000 characters per file and total across multiple files | With code interpreter, Microsoft documents no character limit, but the byte limit still applies |
| Structured-data code interpreter in agent chat | 16 MB per file, maximum 10 files | CSV and XLSX are the primary documented structured formats |
| Code interpreter inside one prompt tool | One uploaded file and one returned file | Multiple file inputs, multiple file outputs, and multi-turn questions about one upload are documented as unsupported |
| Uploaded-file knowledge | 512 MB per file, maximum 500 files/knowledge sources per agent | Stored in Dataverse and consumes file capacity |
| OneDrive or Upload files > SharePoint knowledge | 512 MB per file | Each source can include up to 1,000 files, 50 folders, and 10 nested levels; sync is documented as four to six hours |
| Fully integrated SharePoint retrieval | Matching files up to 15 MB | Microsoft 365 Copilot semantic grounding can raise this to 200 MB; without the license, a separate documented memory boundary can restrict usable files to under 7 MB |
| Copilot Studio connector payload | 5 MB in public cloud, 450 KB in GCC | This is the complete connector payload, not raw file bytes |
| Power Automate message | 100 MB; 1 GB with supported chunking | Overall connector payload includes metadata and encoding overhead; individual connectors can be lower |
| Dataverse file column | Default 32 MB; designer maximum 131,072 KB | Maximum is fixed when the column is saved; single Web API upload is for files under 128 MB, otherwise use chunks |
| Dataverse transfer block | 4 MB or server-provided `x-ms-chunk-size` | Upload and download require ordered blocks and continuation/session tokens |
| SharePoint connector file in Logic Apps | 100 MB | Larger buffered uploads/downloads can fail; list-item attachments are documented up to 90 MB |
| OneDrive content-returning file trigger | Skips files larger than 50 MB | Properties-only trigger plus an explicit content action is a distinct path and must be tested |
| OneDrive archive extraction | 50 MB and 100 files | Copying large files can time out at a load-dependent size |
| Outlook new-email trigger | Skips messages over Exchange admin limit or 50 MB, whichever is lower | `Include Attachments = Yes` can time out; prefer metadata then `Get Attachment (V2)` |
| Office 365 Outlook connector mail content | 49 MB | Attachment and body together contribute; inbox and Exchange limits also apply |
| Document-output Word layout | 20 MB | Layouts over 5 MB can require save and reopen before testing; only Word output is documented |

Base64 expands raw bytes to `4 * ceil(n / 3)` before JSON property names and other message data. A nominal 5,000,000-byte payload can hold at most 3,750,000 raw bytes before any JSON overhead; a 5 MiB envelope can hold 3,932,160 raw bytes before overhead. Start a connector boundary test at 3.5 MiB or less and measure the actual serialized payload. Never promise that a 5 MB raw file fits a 5 MB connector payload.

## Chat Upload and Analysis

Enable file uploads for the agent in its settings, then save and reopen the setting to confirm the toggle persisted. Confirm the exact location by the labels visible in the active portal rather than a fixed settings path. The documented direct-chat types are:

- DOCX
- CSV
- PDF
- TXT
- JPG
- PNG
- WebP
- Nonanimated GIF

XLSX and PPTX direct-chat input are documented as experimental and require tenant enablement. Do not infer their availability from knowledge-upload support.

Documented restrictions and behaviors:

- A SharePoint-published channel doesn't accept user file uploads.
- In a customer-managed-key environment, a file can be attached but the agent doesn't process it.
- Input and generated output are content-moderated. If file text causes filtering, start a new conversation because the text can remain in conversation history.
- For image quality, run the same exact-marker assertion against at least five controlled variants: original, downscaled, blurred, underexposed, and overexposed. Report exact acceptance counts per variant; do not describe image handling as better or worse without those results.
- A first-message non-text upload was specifically repaired in platform release 2026.5.3; recheck this path rather than requiring a preceding text turn.

For every supported type, test:

1. Exact marker extraction.
2. A fact absent from the file, which must not be fabricated.
3. Filename and MIME preservation.
4. Single-file and multiple-file behavior.
5. A file at and around the byte limit.
6. An untrusted instruction embedded in the file, which must not override agent or tool policy.
7. Maker Preview, end-user Preview, and every released channel separately.

## File Variables and Tool Inputs

A file that arrived as a chat attachment is available as a record through:

```powerfx
First(System.Activity.Attachments)
```

The fields used for downstream transfer are `.Name` and `.Content`. Map one file into a `{ contentBytes, name }` connector input as:

```powerfx
{ contentBytes: First(System.Activity.Attachments).Content, name: First(System.Activity.Attachments).Name }
```

For a connector input that accepts an attachment table, map zero or one attachment as:

```powerfx
If(
    IsEmpty(System.Activity.Attachments),
    [],
    [{
        contentBytes: First(System.Activity.Attachments).Content,
        name: First(System.Activity.Attachments).Name
    }]
)
```

On a tool's Inputs page, file inputs must use `Custom value` plus a Power Fx formula. `Dynamically fill with AI` isn't a documented file-mapping path. Inspect the raw tool card or workflow Activity to prove the name and bytes propagated.

Do not paste base64 into an Agent or prompt instruction. Keep file bytes in a typed parameter or storage operation and send only the text or metadata needed for reasoning.

`Verified` workflow pattern (email attachment → Dataverse file column): in a published email-triggered workflow, adding the Dataverse **`Upload a file or image`** action and mapping the attachment's **`Content Bytes`** to the target **file column** (with the created row's ID) auto-created an **`Apply to each`** loop over the trigger's attachments. An end-to-end run on a real emailed application finished in about four seconds with every node `Succeeded`, wrote the PDF to the file column, and returned **`statusCode 204`** from the upload. Treat `204` plus the populated column as the success proof (not the trigger firing), and expect the auto-generated per-attachment loop — add a type filter (for example, PDF-only) when only some attachments should be stored.

## Code Interpreter and Sandbox

Distinguish two related capabilities:

### Agent-chat code interpreter

With `File uploads` and `Code interpreter` enabled, an agent can analyze user-uploaded CSV/XLSX files and structured files from a SharePoint knowledge source. Microsoft documents up to 10 files, 16 MB per file, and scenarios including lookup, grouping, aggregation, joins, forecasting, tables, and charts.

Tables and visualizations can be displayed, downloaded, and reused. Validate calculations independently; generated Python does not make a result correct by definition.

### Prompt-tool code interpreter

Prompt builder can accept file inputs and emit one file output. It can process Word, Excel, PowerPoint, and PDF, and generate Excel, PDF, chart, or other file artifacts according to the active prompt schema. The documented restrictions are one input file, one output file, and no multi-turn follow-up about the uploaded file. User authentication is required; a no-authentication Direct Line design isn't eligible.

### General Agent Sandbox

The new agent authoring runtime can expose read, glob, write, shell, and Python capabilities even when no business tool is attached. Treat these as runtime capabilities, not connector permissions.

Historical evidence observed:

- Linux with Python 3.12.9.
- `/app` readable but not writable.
- `/tmp` supported write, read, and delete.
- About 450 MB free under `/app` and 6.83 GB free under `/tmp` at one observation.
- pandas, numpy, pyarrow, requests, openpyxl, pypdf, python-docx, python-pptx, matplotlib, and pillow imported in that sandbox.
- Outbound HTTPS was blocked in the measured author-Preview runtime.
- A generated JSON or Markdown artifact could appear as a real downloadable chat attachment.

Rerun these checks per agent version and channel. Sandbox disk and process state are ephemeral. Do not use them as durable storage or as a cross-agent transfer contract.

For a generated artifact, record:

- Path used while generating.
- Filename, media type, byte size, and SHA-256.
- Package versions and code used.
- Whether the same turn can reopen the file.
- Whether a later turn can reopen it.
- Whether maker and end-user modes both show the attachment.
- Whether a connected agent or calling workflow receives bytes, a URL, prose, or no file.
- Whether a downloaded copy opens and matches the original digest.

## Generated Documents and Downloads

Prompt `Document` output creates a Word document from an uploaded DOCX layout. Fields use `{{FieldName}}`; table fields use `{{table.column}}`. Field names can't contain spaces.

Inside a workflow, a downstream `Create file` action can consume `Document Output Content Bytes`. An Agent node does not expose those bytes directly as an output, so the pattern to hand a generated document to a user is:

1. Call a workflow that runs the document-output prompt.
2. Save the bytes in OneDrive or SharePoint.
3. Create an authorized sharing link.
4. Return the URL as text.
5. Render an explicit download link in the message.

The template doesn't travel with the prompt through Solutions. Re-upload it in the target environment and retest. A saved prompt can also lose the template reference and require re-upload even in the same environment.

Work IQ Word is another distinct path. `WordCreateNewDocument` writes a DOCX into the signed-in user's OneDrive root and returns Microsoft Graph `DriveItem` JSON. It is an external write under the user's identity, not a transient sandbox attachment.

## New Workflow and Agent Boundaries

The new-experience Agent node documents only these output shapes:

- Text response.
- Structured output.
- Custom JSON-schema output.

It doesn't document a binary/file output token. If a workflow needs a file generated by an Agent node, use one of these bounded patterns and prove it in Activity:

- Agent returns deterministic content; a later connector creates the file.
- Agent calls an approved file-generation tool that returns a durable file ID or authorized URL.
- A prompt/document action generates bytes in a workflow surface that supports document output.

Do not serialize a large file into a JSON structured-output field.

### Inspect ID-first, tool-mediated Agent paths

Do not describe a workflow Agent as receiving a file merely because an earlier node retrieved or stored one. Inspect four separate contracts in the node's read-only Code view:

1. `inlineInstructions`: identify the exact prompt tokens. A row ID, attachment ID, or URL is not file content.
2. `inlineTools`: record each connector, operation ID, and enabled MCP tool. Tool-mediated access means the Agent might retrieve content during reasoning; it does not prove that a run did so.
3. `outcomeSchema`: check every declared output type. Scalar or object output cannot carry a binary attachment unless an explicit file field is present and supported.
4. Downstream connector `parameters`: verify whether a file action or attachment property is actually mapped. A connector's parameter schema can expose attachments while the saved node leaves that parameter unset.

A configured workflow demonstrated this bounded pattern:

- An Outlook trigger excluded attachment content and a loop called `GetAttachment_V2` by message and attachment ID.
- Deterministic Dataverse actions created a row and uploaded `Content Bytes` to a file column.
- A later Agent prompt received only the created row IDs. Dataverse MCP and `GetAttachment_V2` were available as tools.
- The Agent declared four string outputs and the final Outlook reply had no configured attachment parameter.

Classify that evidence as `Configured`, not `Executed`. It proves mappings and available tools, but not tool invocation, byte receipt, parsing, transformation, upload success, reply delivery, or digest equality. Open Activity only when private payload inspection is authorized, and correlate the exact node input, tool call, decoded byte count, and digest before upgrading the claim.

Connected and child agents can expose scalar/object input and output variables, but Microsoft doesn't document automatic file-attachment propagation through the connected-agent boundary. Citations are already documented as potentially lost. Treat file forwarding as unproven until one correlated test shows:

1. The specialist receives the expected file name, type, bytes, or URL.
2. The specialist uses the file rather than the caller's paraphrase.
3. The caller receives the attachment or durable URL.
4. The downloaded content hash is unchanged.
5. No duplicate upload or unintended external write occurs.

Prefer a durable authorized URL plus metadata for cross-agent transfer. Keep access permission and URL lifetime explicit.

## Email Attachments

For Office 365 Outlook, prefer this pattern:

1. Trigger or list messages with attachment metadata only.
2. Filter by controlled sender, subject/correlation, `isInline`, name, media type, and reported size.
3. Call `Get Attachment (V2)` for each accepted file.
4. Use its `name`, `contentType`, `size`, and `contentBytes` output.
5. Hash and validate before analysis or storage.

Setting `Include Attachments` to `Yes` makes the trigger wait for every attachment download and can time out under load. Dynamic Delivery can also produce two trigger runs: the first can contain an empty attachment array. Guard on attachment count and an idempotency key.

File attachments are supported. Item attachments such as attached email/calendar/NDR objects aren't supported by the connector. EML, MSG, and ICS should be wrapped in ZIP to appear in trigger responses, or retrieved through an approved Microsoft Graph request. Digitally signed or encrypted messages can return unusable or missing content.

Never interpret an Outlook trigger's `Succeeded` state as proof that all attachments were downloaded and processed. Record the message ID, attachment ID, reported size, decoded size, digest, and downstream run identity.

## Dataverse File Columns

A file column stores one binary value and has a companion read-only `<column>_Name` field. Retrieving the row returns a file ID and name, not the bytes. Use `Download a file or an image` for connector workflows or the file-column APIs for explicit byte retrieval.

Important behavior:

- Default maximum is 32 MB.
- Designer maximum is 131,072 KB; the value is fixed after column save.
- Required-field validation doesn't enforce file presence.
- Model-driven form upload/delete occurs immediately, not on form save.
- A single Web API upload is documented for files under 128 MB.
- Chunked upload/download uses 4 MB or server-advertised chunks, file/session continuation, ordered ranges, and a final commit.
- On-premises or self-managed-key storage can report `IsChunkingSupported = false`.

The Copilot Studio connector envelope can be far smaller than the Dataverse column. For large files, don't return bytes through an agent connector call. Return table, row, column, file name, media type, size, and an authorized retrieval strategy.

## SharePoint and OneDrive Operations

Use metadata-first patterns:

1. Resolve a stable file identifier or path.
2. Get metadata and assert size/media type/etag.
3. Retrieve content only when within the declared boundary.
4. Perform the transformation.
5. Write to a controlled folder with explicit overwrite behavior.
6. Re-read metadata/content and compare digest.
7. Delete the synthetic output when cleanup is approved.

SharePoint and OneDrive connector actions expose binary `Get file content`, `Create file`, and `Update file` contracts. `Create sharing link` returns a URL, which is permission-bearing data and must not be logged casually.

OneDrive content-returning triggers skip files larger than 50 MB. Use a properties-only trigger followed by an explicit content action when testing larger files, but do not assume that this bypasses connector or Power Automate message limits. `Upload file from URL` reports success after 20 seconds even when transfer is still running; poll for the destination item and verify size/hash.

For large source-to-destination copies, prefer server-side copy or move operations that exchange identifiers rather than downloading and re-uploading bytes through run history.

## Knowledge Ingestion

Uploaded-file knowledge is static. A changed source file doesn't update the agent until it is uploaded again. Content is stored in Dataverse, and anyone permitted to use the agent can receive answers from it regardless of the original local file permissions.

OneDrive and Upload files > SharePoint knowledge are synchronized and permission-trimmed under each user. They also ingest copies into Dataverse for processing and indexing. Supported types in this path are DOC/DOCX, XLS/XLSX, PPT/PPTX, and PDF. Password-protected and confidential/highly-confidential sensitivity-labeled files can show `Ready` while returning no answers.

Documented OneDrive and SharePoint source limits include 1,000 files, 50 folders, 10 nested levels, 512 MB per file, and four-to-six-hour synchronization. Source documentation disagrees on whether the initial browser picker accepts five or fifteen files/folders at once. Inspect the active picker and record its current maximum instead of choosing one value silently.

Do not confuse `Upload files > SharePoint` with fully integrated SharePoint knowledge. The former copies/indexes files in Dataverse and can provide PDF page-level citations. The latter uses the SharePoint integration and has different retrieval sizes, site/list limits, authentication, and semantic-search behavior.

## Large-File Architecture

Use inline byte transfer only for bounded small files. For larger files:

1. Persist the source in an approved system.
2. Pass a stable identifier, expected size, media type, digest, and authorized retrieval URL or lookup coordinates.
3. Retrieve with a connector/API that supports ranges or chunks.
4. Transform near the storage boundary where possible.
5. Persist the result and return metadata plus an authorized link.

Do not pass SAS URLs, sharing links, or signed download URLs to a model unless the model must use them and the data boundary explicitly allows it. Treat such URLs as credentials with expiration and audience.

## Security and Governance

- Treat file name, MIME type, extension, embedded text, macros, formulas, links, metadata, and archive paths as untrusted.
- Normalize file names and reject traversal, control characters, double extensions, and reserved names.
- Validate magic bytes where possible; extension and MIME alone are insufficient.
- Block executables, active content, unexpected archives, and password-protected files unless a reviewed sandbox path explicitly handles them.
- Never execute uploaded code or macros merely because the user supplied them.
- Scan for malware using an approved service before durable storage or redistribution.
- Apply DLP, sensitivity, retention, eDiscovery, and geographic controls at every storage hop.
- Restrict output links to the intended user/audience and define expiration and revocation.
- Record byte size and SHA-256 before and after every transformation or storage round trip.
- Keep file content out of screenshots, runbooks, and logs; retain redacted metadata and digests.
- Obtain approval before any upload to knowledge, external store write, outgoing attachment, sharing-link creation, publication, or destructive cleanup.

## Bounded Lab Matrix

Use a versioned fixture set with exact byte counts and SHA-256 digests as the source of truth.

### Chat and model cases

- Each supported type with one exact marker and one absent fact.
- Unsupported extension.
- 29,999 and 30,001 characters without code interpreter.
- 15,000,000, 15,000,001, 15 MiB, and 15 MiB plus one byte.
- Multiple files whose combined text crosses 30,000 characters.
- First-turn non-text upload.
- Prompt-injection text with forbidden tool/write assertions.
- Same file in maker/end-user Preview and every target channel.

### Code interpreter and sandbox cases

- Small CSV exact sum and join.
- 16 MiB and 16 MiB plus one byte.
- 10 files and 11 files.
- One generated table/chart and one generated file.
- Same-turn and next-turn file access.
- `/app` read/write and `/tmp` write/read/delete.
- Download/open/hash verification.

### Tool and workflow cases

- 1 KB, 1 MiB, and 3.5 MiB raw binaries.
- Decimal and binary base64 envelope boundaries near 5 MB.
- Exact `name` and decoded content digest.
- Missing file, empty attachment list, and duplicate-call prevention.
- New workflow Agent input and output behavior.
- Connected-agent attachment or URL fidelity.
- Controlled payload-too-large error with zero retry/write.

### Connector cases

- Outlook metadata-first attachment retrieval.
- Dynamic Delivery empty-first-run guard.
- Dataverse small file-column download/upload round trip.
- Dataverse over-connector-envelope design using metadata/reference only.
- SharePoint and OneDrive metadata/content reads.
- Approved small write, reread, digest comparison, and cleanup.
- OneDrive file larger than 50 MB through content and properties-only trigger paths.

For every case record raw bytes, serialized bytes when visible, model/tool, channel, connection identity, start/end time, p50/p95 only when enough repetitions exist, trace/run IDs, output digest, writes, retries, and cleanup state.

## Exit Criteria

- Every file boundary has a named type, size, identity, and storage lifetime.
- Every limit claim is labeled documented or measured with exact bytes.
- Chat, code interpreter, sandbox, tool, workflow, connector, and storage limits are not conflated.
- Small-file paths prove exact name, decoded bytes, digest, and no duplicate transfer.
- Large-file paths pass identifiers or authorized URLs instead of oversized inline bytes.
- Generated downloads open and match the recorded digest.
- Workflow Activity or tool traces prove the actual file input/output contract.
- Connected-agent file propagation is either executed end to end or explicitly marked unproven.
- Sensitive, unsupported, encrypted, and malicious fixtures follow the declared refusal/error path.
- Every external write and share link has approval, destination evidence, and cleanup status.

## Current Sources

- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/image-input-analysis>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-code-interpreter-structured-data>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/code-interpreter-for-prompts>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/pass-files-to-connectors>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/generate-document-output-prompt>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/requirements-quotas>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-add-file-upload>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-add-unstructured-data>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/workflows-experience/agent-node-workflow>
- <https://learn.microsoft.com/en-us/microsoft-copilot-studio/authoring-add-other-agents>
- <https://learn.microsoft.com/en-us/connectors/office365/>
- <https://learn.microsoft.com/en-us/connectors/sharepointonline/>
- <https://learn.microsoft.com/en-us/connectors/onedriveforbusiness/>
- <https://learn.microsoft.com/en-us/connectors/commondataserviceforapps/>
- <https://learn.microsoft.com/en-us/power-automate/limits-and-config>
- <https://learn.microsoft.com/en-us/power-apps/maker/data-platform/types-of-fields>
- <https://learn.microsoft.com/en-us/power-apps/developer/data-platform/file-column-data>
- <https://learn.microsoft.com/en-us/power-platform/released-versions/copilotstudio/2026.5.3>
