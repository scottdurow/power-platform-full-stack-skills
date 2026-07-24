// power-pages/src/models.ts — domain types for the public careers portal.

export interface JobPosting {
  id: string;
  title: string;
  publishingStatus: number;
  location: string;
}

export interface JobCategory {
  id: string;
  name: string;
}

export interface JobApplication {
  id: string;
  jobPostingId: string;
  applicantName: string;
  applicationStatus: number;
}
