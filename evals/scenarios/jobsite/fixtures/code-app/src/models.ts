// code-app/src/models.ts — domain types for the internal admin app.

export interface JobPosting {
  id: string;
  title: string;
  publishingStatus: number;
  location: string;
}

export interface JobApplication {
  id: string;
  jobPostingId: string;
  applicantName: string;
  applicationStatus: number;
}
