// power-pages/src/services/dataverse/DataverseApplicationService.ts
// Dataverse implementation for the deployed portal. Reads use the Power Pages Web
// API (same-origin /_api, cookie-authenticated — NO bearer token, NO embedded
// secret). WRITES do NOT hit the table directly: they call the secure server-logic
// endpoints, which run the published/closing/duplicate checks and the Custom API
// state machine server-side where the browser cannot tamper with them.

import type {
  IApplicationService,
  SubmitApplicationDto,
  SubmitApplicationResult,
} from '../interfaces';
import type { JobApplication } from '../../models';

// Power Pages injects an anti-forgery token for same-origin API calls.
async function requestVerificationToken(): Promise<string> {
  const res = await fetch('/_services/auth/token', { method: 'GET' });
  return res.text();
}

function mapApplication(record: Record<string, unknown>): JobApplication {
  return {
    id: String(record.js_jobapplicationid),
    jobPostingId: String(record._js_jobposting_value ?? ''),
    applicantName: String(record.js_applicantname ?? ''),
    applicationStatus: Number(record.js_applicationstatus ?? 86000000),
  };
}

export class DataverseApplicationService implements IApplicationService {
  async getMyApplications(): Promise<JobApplication[]> {
    const res = await fetch(
      '/_api/js_jobapplications?$select=js_jobapplicationid,js_applicantname,js_applicationstatus,_js_jobposting_value',
      { headers: { Accept: 'application/json' } },
    );
    const data = await res.json();
    return (data.value ?? []).map(mapApplication);
  }

  async submit(dto: SubmitApplicationDto): Promise<SubmitApplicationResult> {
    const token = await requestVerificationToken();
    const res = await fetch('/_api/serverlogics/submit-application', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', __RequestVerificationToken: token },
      body: JSON.stringify(dto),
    });
    return (await res.json()) as SubmitApplicationResult;
  }

  async uploadResume(applicationId: string, file: File): Promise<SubmitApplicationResult> {
    // Stream the file straight into the js_resume File column via the same-origin
    // Web API file endpoint. The bytes are the request body (NOT base64 in JSON), the
    // file name rides the x-ms-file-name header, and the anti-forgery token authorizes
    // the write. Cookie auth only — no bearer token, no embedded secret.
    const token = await requestVerificationToken();
    const res = await fetch(`/_api/js_jobapplications(${applicationId})/js_resume`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/octet-stream',
        'x-ms-file-name': file.name,
        __RequestVerificationToken: token,
      },
      body: file,
    });
    if (!res.ok) {
      return { success: false, error: 'Resume upload failed. Please try again.', code: 'INVALID' };
    }
    return { success: true, applicationId };
  }

  async withdraw(applicationId: string): Promise<SubmitApplicationResult> {
    const token = await requestVerificationToken();
    const res = await fetch('/_api/serverlogics/withdraw-application', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', __RequestVerificationToken: token },
      body: JSON.stringify({ applicationId }),
    });
    return (await res.json()) as SubmitApplicationResult;
  }
}
