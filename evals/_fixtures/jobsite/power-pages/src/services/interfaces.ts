// power-pages/src/services/interfaces.ts
// IoC service contracts for the public JobSite careers portal. Pages depend on
// these interfaces; an in-memory implementation backs local development and a
// Dataverse implementation backs the deployed portal.

import type { JobPosting, JobApplication } from '../models';

export interface IJobService {
  /** Published postings only — the public listing. */
  getPublishedJobs(): Promise<JobPosting[]>;
  getJobById(id: string): Promise<JobPosting | null>;
}

export interface SubmitApplicationDto {
  jobPostingId: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  coverLetter: string;
}

export interface SubmitApplicationResult {
  success: boolean;
  applicationId?: string;
  error?: string;
  code?: string;
}

export interface IApplicationService {
  /** Applications belonging to the signed-in applicant. */
  getMyApplications(): Promise<JobApplication[]>;
  /** Submit an application via the secure server-logic endpoint. */
  submit(dto: SubmitApplicationDto): Promise<SubmitApplicationResult>;
  /**
   * Upload the applicant's resume into the js_resume File column of their own
   * application. Goes through the same-origin Web API file endpoint — never base64
   * into a text column, never a bearer token.
   */
  uploadResume(applicationId: string, file: File): Promise<SubmitApplicationResult>;
  /** Withdraw one of the applicant's own applications via server logic. */
  withdraw(applicationId: string): Promise<SubmitApplicationResult>;
}
