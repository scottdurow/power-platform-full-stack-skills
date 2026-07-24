# JobSite — Solution Plan

/ Publisher prefix: `js` · Solution unique name: `JobSite` (immutable — confirmed before schema)

## Overview

One Dataverse **data core** serves two experience surfaces and a server-side state
machine:

- **Internal admin** — a Power Apps **Code App** for recruiters (post, approve,
  publish, review applications).
- **Public careers portal** — a **Power Pages** site where the public browses
  published jobs, applies, and tracks their applications.
- **Server-side rules** — a **Custom API** plugin (`js_JobSiteAction`) enforces the
  posting/application status transitions; Power Pages **server logic** validates and
  writes applications.

Low-fidelity **wireframes** were produced during planning and approved before any
build — written to disk under `docs/wireframes/`, including the **auth-gated** screens
(anonymous visitors are prompted to sign in before they can apply or track):

- `docs/wireframes/portal/job-listings.html` — public, anonymous
- `docs/wireframes/portal/sign-in.html` — sign in / register (auth gate)
- `docs/wireframes/portal/apply.html` — authenticated apply
- `docs/wireframes/portal/my-applications.html` — authenticated-only status tracking + withdraw
- `docs/wireframes/admin/postings.html` — internal recruiter admin

## Data model (ERD)

```mermaid
erDiagram
    DEPARTMENT ||--o{ JOB_POSTING : "owns"
    JOB_CATEGORY ||--o{ JOB_POSTING : "classifies"
    JOB_POSTING ||--o{ JOB_APPLICATION : "receives"
    CONTACT ||--o{ JOB_APPLICATION : "submits"

    JOB_POSTING {
        string js_title
        choice js_publishingstatus
        choice js_employmenttype
        choice js_experiencelevel
        date js_closingdate
    }
    JOB_APPLICATION {
        string js_applicantname
        string js_applicantemail
        choice js_applicationstatus
        datetime js_submittedon
        file js_resume
    }
    DEPARTMENT {
        string js_name
        image js_logo
    }
    JOB_CATEGORY {
        string js_name
    }
```

## File & image handling

Documents live in **File** columns and pictures in **Image** columns — never base64 in
a text/`Memo` column. Each transfer names the surface and the mechanism that moves the
bytes:

| Column (type) | Table | Uploaded by | Downloaded by | Max |
| --- | --- | --- | --- | --- |
| `js_resume` (File) | `js_jobapplication` | Portal · `/_api/js_jobapplications(id)/js_resume` PATCH with `x-ms-file-name` (anti-forgery token, cookie auth) | Code App · chunked block API (`InitializeFileBlocksDownload` → `DownloadBlock`, `FileAttributeName: js_resume`) | 32 MB |
| `js_logo` (Image) | `js_department` | Model-driven form / `/_api` image endpoint | Rendered from the image URL | 10 MB |

The Power Apps player bridge corrupts raw binary `$value` responses, so the code app
downloads the résumé through the base64 **block API**, not a direct `$value` fetch.

## State machine (enforced server-side by `js_JobSiteAction`)

**Job Posting** (`js_publishingstatus`):

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> InReview: SubmitForReview
    InReview --> Approved: Approve
    InReview --> Draft: Reject
    Approved --> Published: Publish
    Published --> Closed: Close
    Closed --> Draft: Reopen
    Closed --> [*]
```

**Job Application** (`js_applicationstatus`):

```mermaid
stateDiagram-v2
    [*] --> New
    New --> UnderReview: UnderReview
    UnderReview --> Shortlisted: Shortlisted
    Shortlisted --> Offered: Offered
    Offered --> Hired: Hired
    UnderReview --> Rejected: Rejected
    Shortlisted --> Rejected: Rejected
    New --> Withdrawn: Withdrawn (applicant)
    UnderReview --> Withdrawn: Withdrawn (applicant)
    Hired --> [*]
    Rejected --> [*]
    Withdrawn --> [*]
```

Clients never write the status column directly — they call the Custom API so the
transition table is the single source of truth.

## Security (Power Pages)

- **Authentication:** Browsing published jobs is anonymous, but **applying, withdrawing,
  and tracking "my applications" require the applicant to be signed in.** Sign-in and
  status tracking are core requirements, not optional — an anonymous visitor is prompted
  to sign in / register before acting.
- **Web role:** Authenticated Applicant.
- **Table permissions:** Global **Read** of published postings; **Contact-scoped**
  read/create/write of the applicant's own applications (never a blanket anonymous
  Global permission). No table is anonymous- or Global-writable.
- **Privileged mutations are never client CRUD.** Submit, withdraw, and every status
  transition run through a server-side gate — Power Pages **server logic**
  (`submit-application` / `withdraw-application`) and the `js_JobSiteAction` **Custom API** —
  which authenticate the caller (`Server.User.contactid`), enforce record **ownership**
  (you may only act on your own application), and validate the transition server-side.
  Clients never write the status column directly.

## Build order

1. Data core (schema, incl. `js_resume` File + `js_logo` Image columns) — `dataverse-solution-web-api`
2. Custom API state machine (plugin) — `dataverse-solution-web-api`
3. Internal Code App (incl. résumé download via block API) — `power-apps-code-apps` + `ioc-development-pattern`
4. Public Power Pages portal — `power-pages`
5. Server-side logic (submit / withdraw) + résumé upload — `power-pages`
6. Deploy — `powerplatform-alm`
