// power-pages/src/services/in-memory/InMemoryApplicationService.ts
// In-memory implementation for local development of the portal (IoC: build the
// pages against this first, then swap in the Dataverse implementation).

import type {
  IApplicationService,
  SubmitApplicationDto,
  SubmitApplicationResult,
} from '../interfaces';
import type { JobApplication } from '../../models';

export class InMemoryApplicationService implements IApplicationService {
  private readonly applications: JobApplication[] = [];
  private readonly resumeNames = new Map<string, string>();

  async getMyApplications(): Promise<JobApplication[]> {
    return [...this.applications];
  }

  async submit(dto: SubmitApplicationDto): Promise<SubmitApplicationResult> {
    if (!dto.jobPostingId || !dto.applicantName || !dto.applicantEmail) {
      return { success: false, error: 'Missing required fields.', code: 'INVALID' };
    }
    const already = this.applications.some((a) => a.jobPostingId === dto.jobPostingId);
    if (already) return { success: false, error: 'Already applied.', code: 'DUPLICATE' };
    const id = `app-${this.applications.length + 1}`;
    this.applications.push({
      id,
      jobPostingId: dto.jobPostingId,
      applicantName: dto.applicantName,
      applicationStatus: 86000000,
    });
    return { success: true, applicationId: id };
  }

  async uploadResume(applicationId: string, file: File): Promise<SubmitApplicationResult> {
    const app = this.applications.find((a) => a.id === applicationId);
    if (!app) return { success: false, error: 'Not found.', code: 'NOT_FOUND' };
    // Locally we only remember that a resume file is attached; the Dataverse impl
    // streams the real bytes into the js_resume File column.
    this.resumeNames.set(applicationId, file.name);
    return { success: true, applicationId };
  }

  async withdraw(applicationId: string): Promise<SubmitApplicationResult> {
    const app = this.applications.find((a) => a.id === applicationId);
    if (!app) return { success: false, error: 'Not found.', code: 'NOT_FOUND' };
    app.applicationStatus = 86000006;
    return { success: true, applicationId };
  }
}
