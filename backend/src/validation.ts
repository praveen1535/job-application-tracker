import { SOURCES, STATUSES, type ApplicationInput } from "./types.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function clean(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

export function validateApplication(body: unknown): { value?: ApplicationInput; errors: string[] } {
  const errors: string[] = [];
  if (!body || typeof body !== "object") return { errors: ["Request body must be a JSON object."] };
  const b = body as Record<string, unknown>;

  const company = clean(b.company);
  const title = clean(b.title);
  const location = clean(b.location);
  const source = clean(b.source);
  const status = clean(b.status) ?? "Applied";
  const postedDate = clean(b.postedDate);
  const appliedDate = clean(b.appliedDate) ?? new Date().toISOString().slice(0, 10);
  const salaryRange = clean(b.salaryRange);
  const jobUrl = clean(b.jobUrl);
  const notes = clean(b.notes);

  if (!company) errors.push("company is required.");
  if (!title) errors.push("title is required.");
  if (!location) errors.push("location is required.");
  if (!source || !(SOURCES as readonly string[]).includes(source)) errors.push(`source must be one of: ${SOURCES.join(", ")}.`);
  if (!(STATUSES as readonly string[]).includes(status)) errors.push(`status must be one of: ${STATUSES.join(", ")}.`);
  if (postedDate && !DATE_RE.test(postedDate)) errors.push("postedDate must be YYYY-MM-DD.");
  if (!DATE_RE.test(appliedDate)) errors.push("appliedDate must be YYYY-MM-DD.");
  if (jobUrl) {
    try { new URL(jobUrl); } catch { errors.push("jobUrl must be a valid URL."); }
  }
  if (company && company.length > 120) errors.push("company is too long.");
  if (title && title.length > 160) errors.push("title is too long.");
  if (notes && notes.length > 2000) errors.push("notes is too long.");

  if (errors.length) return { errors };
  return {
    errors,
    value: {
      company: company!, title: title!, location: location!,
      source: source as ApplicationInput["source"],
      status: status as ApplicationInput["status"],
      postedDate, appliedDate, salaryRange, jobUrl, notes,
    },
  };
}
