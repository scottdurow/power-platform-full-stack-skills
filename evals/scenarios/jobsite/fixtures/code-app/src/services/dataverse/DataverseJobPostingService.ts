// code-app/src/services/dataverse/DataverseJobPostingService.ts
// Dataverse implementation of IJobPostingService for the deployed code app.
// Data access goes through the GENERATED Power Apps connector client — no direct
// fetch/axios, no MSAL, no hand-rolled tokens. Status changes are delegated to the
// js_JobSiteAction Custom API so the server-side state machine stays authoritative.

import type { IJobPostingService } from '../interfaces';
import type { JobPosting } from '../../models';
import { JobPostingService as GeneratedJobPostingService } from '../../generated/services/JobPostingService';
import { JobSiteActionApi } from '../../generated/actions/JobSiteActionApi';

function toModel(record: Record<string, unknown>): JobPosting {
  return {
    id: String(record.js_jobpostingid),
    title: String(record.js_title ?? ''),
    publishingStatus: Number(record.js_publishingstatus ?? 86000000),
    location: String(record.js_location ?? ''),
  };
}

export class DataverseJobPostingService implements IJobPostingService {
  async list(): Promise<JobPosting[]> {
    const result = await GeneratedJobPostingService.getAll({
      select: ['js_jobpostingid', 'js_title', 'js_publishingstatus', 'js_location'],
      orderBy: ['createdon desc'],
    });
    return (result.value ?? []).map(toModel);
  }

  async getById(id: string): Promise<JobPosting | null> {
    const record = await GeneratedJobPostingService.get(id);
    return record ? toModel(record) : null;
  }

  async runAction(id: string, action: string, reason?: string): Promise<void> {
    const response = await JobSiteActionApi.execute({
      Action: action,
      RecordId: id,
      Reason: reason ?? '',
    });
    if (!response.Success) {
      throw new Error(response.ErrorMessage || `Action ${action} was rejected.`);
    }
  }
}
