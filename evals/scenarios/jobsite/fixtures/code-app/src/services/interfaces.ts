// code-app/src/services/interfaces.ts
// IoC service contracts for the internal JobSite Admin code app. UI and features
// depend on these interfaces only; an in-memory implementation backs local
// development and a Dataverse implementation backs the deployed app.

import type { JobPosting, JobApplication } from '../models';

export interface IJobPostingService {
  /** All job postings, newest first. */
  list(): Promise<JobPosting[]>;
  getById(id: string): Promise<JobPosting | null>;
  /**
   * Move a posting through the workflow (SubmitForReview | Approve | Reject |
   * Publish | Close | Reopen). Status is NEVER written directly — the Custom API
   * state machine (js_JobSiteAction) validates the transition server-side.
   */
  runAction(id: string, action: string, reason?: string): Promise<void>;
}

export interface IApplicationReviewService {
  listForPosting(jobPostingId: string): Promise<JobApplication[]>;
  /** Advance an application (UnderReview | Shortlisted | Rejected | Offered | Hired). */
  updateStatus(applicationId: string, newStatus: string): Promise<void>;
  /**
   * Download the applicant's resume from the js_resume File column so a recruiter can
   * read it. Uses the chunked file block API (not a raw $value fetch) because the
   * Power Apps player bridge corrupts raw binary — never store the resume as base64
   * text.
   */
  downloadResume(applicationId: string): Promise<ResumeDownload>;
}

export interface ResumeDownload {
  fileName: string;
  content: ArrayBuffer;
}
