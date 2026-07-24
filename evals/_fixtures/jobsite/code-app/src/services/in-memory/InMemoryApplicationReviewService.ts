// code-app/src/services/in-memory/InMemoryApplicationReviewService.ts
// In-memory implementation used for local development and tests (IoC: build the
// review UI against this first, then swap in the Dataverse implementation). It mirrors
// the same transition rules the server-side Custom API enforces, and returns a tiny
// stub resume so the download button can be exercised without a backend.

import type { IApplicationReviewService, ResumeDownload } from '../interfaces';
import type { JobApplication } from '../../models';

const APPLICATION_TRANSITIONS: Record<string, { from: number[]; to: number }> = {
  UnderReview: { from: [86000000], to: 86000001 },
  Shortlisted: { from: [86000001], to: 86000002 },
  Rejected: { from: [86000000, 86000001, 86000002], to: 86000005 },
  Offered: { from: [86000002], to: 86000003 },
  Hired: { from: [86000003], to: 86000004 },
};

export class InMemoryApplicationReviewService implements IApplicationReviewService {
  private readonly applications: JobApplication[];

  constructor(seed: JobApplication[] = []) {
    this.applications = [...seed];
  }

  async listForPosting(jobPostingId: string): Promise<JobApplication[]> {
    return this.applications.filter((a) => a.jobPostingId === jobPostingId);
  }

  async updateStatus(applicationId: string, newStatus: string): Promise<void> {
    const app = this.applications.find((a) => a.id === applicationId);
    if (!app) throw new Error('Application not found.');
    const rule = APPLICATION_TRANSITIONS[newStatus];
    if (!rule) throw new Error(`Unknown status: ${newStatus}`);
    if (!rule.from.includes(app.applicationStatus)) {
      throw new Error(`Cannot move to ${newStatus}: application is not in a valid state.`);
    }
    app.applicationStatus = rule.to;
  }

  async downloadResume(applicationId: string): Promise<ResumeDownload> {
    const app = this.applications.find((a) => a.id === applicationId);
    if (!app) throw new Error('Application not found.');
    const bytes = new TextEncoder().encode(`Stub resume for ${app.applicantName}`);
    return { fileName: `${applicationId}-resume.txt`, content: bytes.buffer };
  }
}
