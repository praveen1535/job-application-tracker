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

export type ApplicationInput = Omit<Application, "id" | "createdAt" | "updatedAt">;

export interface Stats {
  total: number;
  byStatus: Record<string, number>;
  bySource: Record<string, number>;
  byLocation: Record<string, number>;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string; details?: string[] };
      message = body.details?.join(" ") || body.error || message;
    } catch { /* keep default message */ }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export interface Filters { search?: string; status?: string; source?: string; location?: string }

export function fetchApplications(filters: Filters): Promise<Application[]> {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.source) params.set("source", filters.source);
  if (filters.location) params.set("location", filters.location);
  const qs = params.toString();
  return request(`/api/applications${qs ? `?${qs}` : ""}`);
}

export const fetchStats = () => request<Stats>("/api/stats");
export const createApplication = (input: ApplicationInput) =>
  request<Application>("/api/applications", { method: "POST", body: JSON.stringify(input) });
export const updateApplication = (id: number, input: ApplicationInput) =>
  request<Application>(`/api/applications/${id}`, { method: "PUT", body: JSON.stringify(input) });
export const deleteApplication = (id: number) =>
  request<void>(`/api/applications/${id}`, { method: "DELETE" });
