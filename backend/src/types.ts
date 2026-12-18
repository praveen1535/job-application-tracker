export const SOURCES = ["LinkedIn", "Naukri", "Portal"] as const;
export const STATUSES = ["Applied", "Assessment", "Interview", "Offer", "Rejected", "Blocked"] as const;
export type Source = (typeof SOURCES)[number];
export type Status = (typeof STATUSES)[number];

export interface Application {
  id: number;
  company: string;
  title: string;
  location: string;
  source: Source;
  status: Status;
  postedDate: string | null;
  appliedDate: string;
  salaryRange: string | null;
  jobUrl: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationInput {
  company: string;
  title: string;
  location: string;
  source: Source;
  status: Status;
  postedDate?: string | null;
  appliedDate: string;
  salaryRange?: string | null;
  jobUrl?: string | null;
  notes?: string | null;
}
