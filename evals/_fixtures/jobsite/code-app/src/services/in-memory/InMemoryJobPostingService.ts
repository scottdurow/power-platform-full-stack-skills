// code-app/src/services/in-memory/InMemoryJobPostingService.ts
// In-memory implementation used for local development and tests (IoC: build the
// UI against this first, then swap in the Dataverse implementation). It mirrors
// the same transition rules the server-side Custom API enforces so the UI behaves
// identically before the backend is connected.

import type { IJobPostingService } from '../interfaces';
import type { JobPosting } from '../../models';

const POSTING_TRANSITIONS: Record<string, { from: number[]; to: number }> = {
  SubmitForReview: { from: [86000000], to: 86000001 },
  Approve: { from: [86000001], to: 86000002 },
  Reject: { from: [86000001], to: 86000000 },
  Publish: { from: [86000002], to: 86000003 },
  Close: { from: [86000003], to: 86000004 },
  Reopen: { from: [86000004], to: 86000000 },
};

export class InMemoryJobPostingService implements IJobPostingService {
  private readonly postings: JobPosting[];

  constructor(seed: JobPosting[] = []) {
    this.postings = [...seed];
  }

  async list(): Promise<JobPosting[]> {
    return [...this.postings];
  }

  async getById(id: string): Promise<JobPosting | null> {
    return this.postings.find((p) => p.id === id) ?? null;
  }

  async runAction(id: string, action: string): Promise<void> {
    const posting = this.postings.find((p) => p.id === id);
    if (!posting) throw new Error('Posting not found.');
    const rule = POSTING_TRANSITIONS[action];
    if (!rule) throw new Error(`Unknown action: ${action}`);
    if (!rule.from.includes(posting.publishingStatus)) {
      throw new Error(`Cannot ${action}: posting is not in a valid state for this transition.`);
    }
    posting.publishingStatus = rule.to;
  }
}
