// code-app/src/services/dataverse/DataverseApplicationReviewService.ts
// Dataverse implementation of IApplicationReviewService for the deployed code app.
// List/update go through the GENERATED connector client; status changes are delegated
// to the js_JobSiteAction Custom API so the server-side state machine stays
// authoritative. The resume download uses the chunked file block API (base64 blocks in
// JSON) because the Power Apps player bridge mangles raw binary $value responses.

import type { IApplicationReviewService, ResumeDownload } from '../interfaces';
import type { JobApplication } from '../../models';
import { ApplicationService as GeneratedApplicationService } from '../../generated/services/ApplicationService';
import { JobSiteActionApi } from '../../generated/actions/JobSiteActionApi';
import {
  getODataClient,
  getInstanceUrl,
  getAuthToken,
  sendODataRequest,
  parseJsonResponse,
} from '../../generated/odataClient';

function toModel(record: Record<string, unknown>): JobApplication {
  return {
    id: String(record.js_jobapplicationid),
    jobPostingId: String(record['_js_jobposting_value'] ?? ''),
    applicantName: String(record.js_applicantname ?? ''),
    applicationStatus: Number(record.js_applicationstatus ?? 86000000),
  };
}

export class DataverseApplicationReviewService implements IApplicationReviewService {
  async listForPosting(jobPostingId: string): Promise<JobApplication[]> {
    const result = await GeneratedApplicationService.getAll({
      filter: `_js_jobposting_value eq ${jobPostingId}`,
      select: ['js_jobapplicationid', 'js_applicantname', 'js_applicationstatus'],
      orderBy: ['js_submittedon desc'],
    });
    return (result.value ?? []).map(toModel);
  }

  async updateStatus(applicationId: string, newStatus: string): Promise<void> {
    const response = await JobSiteActionApi.execute({
      Action: newStatus,
      RecordId: applicationId,
      Reason: '',
    });
    if (!response.Success) {
      throw new Error(response.ErrorMessage || `Status change ${newStatus} was rejected.`);
    }
  }

  async downloadResume(applicationId: string): Promise<ResumeDownload> {
    const client = await getODataClient();
    const token = await getAuthToken(client);
    const apiBase = `${getInstanceUrl()}/api/data/v9.2`;

    // Step 1: initialize a block download for the js_resume File column.
    const initBody = JSON.stringify({
      Target: {
        '@odata.type': 'Microsoft.Dynamics.CRM.js_jobapplication',
        js_jobapplicationid: applicationId,
      },
      FileAttributeName: 'js_resume',
    });
    const initResult = await sendODataRequest(
      client,
      token,
      apiBase,
      `${apiBase}/InitializeFileBlocksDownload`,
      'POST',
      initBody,
    );
    const init = parseJsonResponse(initResult);
    const fileContinuationToken = init.FileContinuationToken as string;
    const fileSizeInBytes = init.FileSizeInBytes as number;
    const fileName = (init.FileName as string) ?? 'resume.pdf';
    if (!fileContinuationToken || !fileSizeInBytes) {
      throw new Error('InitializeFileBlocksDownload returned no token or size.');
    }

    // Step 2: pull 4 MB blocks (base64 in JSON survives the bridge's text encoding).
    const BLOCK_SIZE = 4 * 1024 * 1024;
    const chunks: Uint8Array[] = [];
    for (let offset = 0; offset < fileSizeInBytes; offset += BLOCK_SIZE) {
      const blockLength = Math.min(BLOCK_SIZE, fileSizeInBytes - offset);
      const blockResult = await sendODataRequest(
        client,
        token,
        apiBase,
        `${apiBase}/DownloadBlock`,
        'POST',
        JSON.stringify({ Offset: offset, BlockLength: blockLength, FileContinuationToken: fileContinuationToken }),
      );
      const base64Data = parseJsonResponse(blockResult).Data as string;
      const binary = atob(base64Data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      chunks.push(bytes);
    }

    // Step 3: stitch the blocks back into one buffer.
    const total = chunks.reduce((sum, c) => sum + c.length, 0);
    const combined = new Uint8Array(total);
    let pos = 0;
    for (const chunk of chunks) {
      combined.set(chunk, pos);
      pos += chunk.length;
    }
    return { fileName, content: combined.buffer };
  }
}
