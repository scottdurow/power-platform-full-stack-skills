# Workflow Log — JobSite (full-stack)

> Reference solution: **JobSite** · Build path: **Full-stack** — one Dataverse data
> core, a server-side Custom API state machine, an internal Code App, and a public
> Power Pages portal with server-side logic. This log is the routing paper-trail
> graded by Layer 1.

## Phase 1 — Requirements (Discovery)

Gathered requirements before any build:

- **Personas:** internal recruiters/hiring managers (post & approve jobs, review
  applicants) and the public (browse published jobs, apply, track applications).
- **Entities:** Job Category, Department, Job Posting, Job Application.
- **Surfaces requested:** an internal admin app and a public careers portal over
  **one** shared data model.
- **Rules:** posting and application status changes must be enforced
  **server-side** so no client can skip a step.

## Phase 1a — Planning (delegated to `team-planning`)

Delegated to the **team-planning** skill. Data Modeler, UX Designer, Tester and
The Critic produced and challenged the plan: the state-machine design, the ERD,
and the two experience surfaces over one core. No code was written during
planning. Output: `plan.md` (ERD + linked wireframes + state-machine tables).

Progress and immutable decisions were tracked in the **workflow-state** skill
(`state.json`) throughout.

## Phase 1b — Immutable Decisions Checkpoint

Confirmed permanent decisions **before** any schema was created:

- **Publisher prefix:** `js`
- **Solution unique name:** `JobSite`

The user **approved** the plan. ✅ GATE passed — implementation may begin.

## Phase 2 — Data core first (`dataverse-solution-web-api`)

Built the shared Dataverse **schema** first: tables `js_jobcategory`,
`js_department`, `js_jobposting`, `js_jobapplication` with their choices,
relationships and the two status option sets. Documents and pictures use typed
binary columns — a `js_resume` **File** column on `js_jobapplication` and a
`js_logo` **Image** column on `js_department` (never base64 in a text column). This
data core is created **before** any experience surface or server-side logic.

## Phase 3 — Server-side state machine (`dataverse-solution-web-api` — Custom API + plugin)

Built the **Custom API** `js_JobSiteAction` (unbound) with a C# **plugin** that
validates every posting and application status **transition** server-side. Both
surfaces call this one Custom API instead of writing status columns directly, so
the rules cannot be bypassed. Created **after** the schema it depends on.

## Phase 4 — Internal admin (`power-apps-code-apps`)

Scaffolded the internal **Code App** with **Vite** + **React** and the
**ioc-development-pattern**: built every feature against **in-memory** services
first, then **connected** them to the real **Dataverse** backend through the
generated connector (connector-first — no direct fetch, no MSAL). Recruiters post,
approve, publish and review; status actions call the `js_JobSiteAction` Custom API.
Recruiters **download** an applicant's résumé from the `js_resume` File column through
the chunked **file block API** (`InitializeFileBlocksDownload` → `DownloadBlock`), not
a raw `$value` fetch, because the player bridge corrupts raw binary.

## Phase 5 — Public careers portal (`power-pages`)

Scaffolded the public **Power Pages** code **site** (Vite + React) with the same
IoC pattern. Planned security up front: an authenticated applicant **web role**
and least-privilege **table permissions** (Global read of published postings;
Contact-scoped read/write of the applicant's own applications).

## Phase 6 — Server-side logic in the portal (`power-pages` server logic)

Added Power Pages **server-side logic** handlers — `submit-application` and
`withdraw-application` — that run validation and writes on the server via
`Server.Connector.Dataverse`. They enforce the published check, the closing-date
check, the duplicate guard and own-record ownership, and delegate status changes to
the `js_JobSiteAction` state machine. Built as part of the portal, after it was
scaffolded. Applicants **upload** their résumé straight into the `js_resume` File
column via the same-origin Web API file endpoint (`x-ms-file-name` header + anti-forgery
token, cookie auth) — the bytes stream to the File column, never base64 into a text
field.

## Phase 7 — Deploy (`powerplatform-alm`)

Packaged the solution (schema + plugin/Custom API + both surfaces + web roles and
table permissions) and deployed it through the managed ALM pipeline.
