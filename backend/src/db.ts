import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type { Application, ApplicationInput } from "./types.js";

const dbPath = resolve(process.env.DATABASE_PATH ?? "./data/job-tracker.db");
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec(`
  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company TEXT NOT NULL,
    title TEXT NOT NULL,
    location TEXT NOT NULL,
    source TEXT NOT NULL CHECK (source IN ('LinkedIn','Naukri','Portal')),
    status TEXT NOT NULL CHECK (status IN ('Applied','Assessment','Interview','Offer','Rejected','Blocked')),
    posted_date TEXT,
    applied_date TEXT NOT NULL,
    salary_range TEXT,
    job_url TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

interface Row {
  id: number; company: string; title: string; location: string;
  source: Application["source"]; status: Application["status"];
  posted_date: string | null; applied_date: string;
  salary_range: string | null; job_url: string | null; notes: string | null;
  created_at: string; updated_at: string;
}

const toApp = (r: Row): Application => ({
  id: r.id, company: r.company, title: r.title, location: r.location,
  source: r.source, status: r.status, postedDate: r.posted_date,
  appliedDate: r.applied_date, salaryRange: r.salary_range,
  jobUrl: r.job_url, notes: r.notes, createdAt: r.created_at, updatedAt: r.updated_at,
});

const SEED: ApplicationInput[] = [
  { company: "Vanguard", title: "Java Full Stack Engineer", location: "Hyderabad", source: "Portal", status: "Applied", postedDate: "2026-12-10", appliedDate: "2026-12-18", notes: "Workday portal application submitted and confirmed." },
  { company: "Amadeus", title: "Software Development Engineer – Full Stack", location: "Bengaluru", source: "Portal", status: "Applied", postedDate: "2026-12-18", appliedDate: "2026-12-18", notes: "Workday portal application submitted and confirmed." },
  { company: "athenahealth", title: "Senior Member of Technical Staff – Back End", location: "Bengaluru", source: "Portal", status: "Applied", postedDate: "2026-12-16", appliedDate: "2026-12-18", notes: "Workday portal application submitted and confirmed." },
  { company: "NCR Atleos", title: "SW Engineer II", location: "Hyderabad", source: "Portal", status: "Applied", postedDate: "2026-12-18", appliedDate: "2026-12-18", notes: "Workday portal application submitted and confirmed." },
  { company: "Phenom", title: "Product Integrations Engineer (Backend Java)", location: "Hyderabad", source: "Portal", status: "Applied", postedDate: "2026-12-18", appliedDate: "2026-12-18", notes: "Company portal application submitted." },
  { company: "DoorDash India", title: "Software Engineer, Backend", location: "Hyderabad", source: "Portal", status: "Applied", postedDate: "2026-12-16", appliedDate: "2026-12-18", notes: "Greenhouse portal application submitted." },
  { company: "Empower", title: "Engineer Software", location: "Bengaluru", source: "Portal", status: "Blocked", postedDate: "2026-12-17", appliedDate: "2026-12-18", notes: "Workday résumé upload would not register; needs retry." },
];

export function seedIfEmpty(): void {
  const row = db.prepare("SELECT COUNT(*) AS c FROM applications").get() as { c: number };
  if (row.c > 0) return;
  for (const item of SEED) createApplication(item);
}

export function listApplications(filters: { search?: string; status?: string; source?: string; location?: string }): Application[] {
  const clauses: string[] = [];
  const params: string[] = [];
  if (filters.search) { clauses.push("(company LIKE ? OR title LIKE ? OR notes LIKE ?)"); const q = `%${filters.search}%`; params.push(q, q, q); }
  if (filters.status) { clauses.push("status = ?"); params.push(filters.status); }
  if (filters.source) { clauses.push("source = ?"); params.push(filters.source); }
  if (filters.location) { clauses.push("location LIKE ?"); params.push(`%${filters.location}%`); }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db.prepare(`SELECT * FROM applications ${where} ORDER BY applied_date DESC, id DESC`).all(...params) as unknown as Row[];
  return rows.map(toApp);
}

export function getApplication(id: number): Application | null {
  const row = db.prepare("SELECT * FROM applications WHERE id = ?").get(id) as Row | undefined;
  return row ? toApp(row) : null;
}

export function createApplication(input: ApplicationInput): Application {
  const result = db.prepare(`
    INSERT INTO applications (company, title, location, source, status, posted_date, applied_date, salary_range, job_url, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(input.company, input.title, input.location, input.source, input.status,
    input.postedDate ?? null, input.appliedDate, input.salaryRange ?? null, input.jobUrl ?? null, input.notes ?? null);
  return getApplication(Number(result.lastInsertRowid))!;
}

export function updateApplication(id: number, input: ApplicationInput): Application | null {
  const result = db.prepare(`
    UPDATE applications SET company=?, title=?, location=?, source=?, status=?, posted_date=?, applied_date=?,
      salary_range=?, job_url=?, notes=?, updated_at=datetime('now') WHERE id=?
  `).run(input.company, input.title, input.location, input.source, input.status,
    input.postedDate ?? null, input.appliedDate, input.salaryRange ?? null, input.jobUrl ?? null, input.notes ?? null, id);
  return result.changes ? getApplication(id) : null;
}

export function deleteApplication(id: number): boolean {
  return db.prepare("DELETE FROM applications WHERE id = ?").run(id).changes > 0;
}

export function getStats() {
  const total = (db.prepare("SELECT COUNT(*) AS c FROM applications").get() as { c: number }).c;
  const byStatusRows = db.prepare("SELECT status, COUNT(*) AS c FROM applications GROUP BY status").all() as unknown as { status: string; c: number }[];
  const bySourceRows = db.prepare("SELECT source, COUNT(*) AS c FROM applications GROUP BY source").all() as unknown as { source: string; c: number }[];
  const byLocationRows = db.prepare("SELECT location, COUNT(*) AS c FROM applications GROUP BY location ORDER BY c DESC").all() as unknown as { location: string; c: number }[];
  return {
    total,
    byStatus: Object.fromEntries(byStatusRows.map((r) => [r.status, r.c])),
    bySource: Object.fromEntries(bySourceRows.map((r) => [r.source, r.c])),
    byLocation: Object.fromEntries(byLocationRows.map((r) => [r.location, r.c])),
  };
}
