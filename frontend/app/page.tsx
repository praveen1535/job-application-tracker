"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  Application, ApplicationInput, SOURCES, STATUSES, Source, Stats, Status,
  createApplication, deleteApplication, fetchApplications, fetchStats, updateApplication,
} from "@/lib/api";

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm: ApplicationInput = {
  company: "", title: "", location: "Hyderabad", source: "Portal", status: "Applied",
  postedDate: today(), appliedDate: today(), salaryRange: "", jobUrl: "", notes: "",
};

const statusClass: Record<Status, string> = {
  Applied: "badge applied", Assessment: "badge assessment", Interview: "badge interview",
  Offer: "badge offer", Rejected: "badge rejected", Blocked: "badge blocked",
};

export default function Home() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [form, setForm] = useState<ApplicationInput>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [apps, nextStats] = await Promise.all([
        fetchApplications({ search, status: statusFilter, source: sourceFilter, location: locationFilter }),
        fetchStats(),
      ]);
      setApplications(apps);
      setStats(nextStats);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? `${err.message} Is the backend running on port 4000?` : "Could not reach the backend.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sourceFilter, locationFilter]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const locations = useMemo(
    () => Array.from(new Set(["Hyderabad", "Bengaluru", ...Object.keys(stats?.byLocation ?? {})])),
    [stats],
  );

  function startAdd() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    setNotice(null);
  }

  function startEdit(app: Application) {
    setForm({
      company: app.company, title: app.title, location: app.location, source: app.source,
      status: app.status, postedDate: app.postedDate ?? "", appliedDate: app.appliedDate,
      salaryRange: app.salaryRange ?? "", jobUrl: app.jobUrl ?? "", notes: app.notes ?? "",
    });
    setEditingId(app.id);
    setShowForm(true);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const payload: ApplicationInput = {
      ...form,
      postedDate: form.postedDate || null,
      salaryRange: form.salaryRange || null,
      jobUrl: form.jobUrl || null,
      notes: form.notes || null,
    };
    try {
      if (editingId) {
        await updateApplication(editingId, payload);
        setNotice(`Updated ${payload.company} — ${payload.title}.`);
      } else {
        await createApplication(payload);
        setNotice(`Added ${payload.company} — ${payload.title}.`);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the application.");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(app: Application) {
    if (!window.confirm(`Delete ${app.company} — ${app.title}?`)) return;
    try {
      await deleteApplication(app.id);
      setNotice(`Deleted ${app.company} — ${app.title}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the application.");
    }
  }

  const set = <K extends keyof ApplicationInput>(key: K, value: ApplicationInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <main className="shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Praveen&apos;s job search</p>
          <h1>Job Application Tracker</h1>
          <p className="subtitle">Java Backend &amp; Full Stack roles in Hyderabad and Bengaluru — LinkedIn, Naukri and company portals in one place.</p>
        </div>
        <button className="primary" onClick={startAdd}>+ Add application</button>
      </header>

      {error && <div className="alert error" role="alert">{error}</div>}
      {notice && <div className="alert success" role="status">{notice}</div>}

      <section className="stats" aria-label="Application statistics">
        <article className="stat highlight"><span>Total applications</span><strong>{stats?.total ?? "—"}</strong></article>
        {STATUSES.map((status) => (
          <article className="stat" key={status}><span>{status}</span><strong>{stats?.byStatus[status] ?? 0}</strong></article>
        ))}
      </section>

      <section className="breakdown">
        <div className="panel">
          <h2>By source</h2>
          {SOURCES.map((source) => (
            <div className="bar-row" key={source}>
              <span>{source}</span>
              <div className="bar"><i style={{ width: `${stats?.total ? ((stats.bySource[source] ?? 0) / stats.total) * 100 : 0}%` }} /></div>
              <b>{stats?.bySource[source] ?? 0}</b>
            </div>
          ))}
        </div>
        <div className="panel">
          <h2>By location</h2>
          {locations.map((location) => (
            <div className="bar-row" key={location}>
              <span>{location}</span>
              <div className="bar alt"><i style={{ width: `${stats?.total ? ((stats.byLocation[location] ?? 0) / stats.total) * 100 : 0}%` }} /></div>
              <b>{stats?.byLocation[location] ?? 0}</b>
            </div>
          ))}
        </div>
      </section>

      {showForm && (
        <form className="panel form" onSubmit={onSubmit}>
          <div className="form-head">
            <h2>{editingId ? "Edit application" : "Add application"}</h2>
            <button type="button" className="ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
          <div className="grid">
            <label>Company<input required value={form.company} onChange={(e) => set("company", e.target.value)} placeholder="e.g. Vanguard" /></label>
            <label>Job title<input required value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Java Full Stack Developer" /></label>
            <label>Location<input required value={form.location} onChange={(e) => set("location", e.target.value)} list="locations" /></label>
            <datalist id="locations"><option value="Hyderabad" /><option value="Bengaluru" /></datalist>
            <label>Source
              <select value={form.source} onChange={(e) => set("source", e.target.value as Source)}>
                {SOURCES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Status
              <select value={form.status} onChange={(e) => set("status", e.target.value as Status)}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Posted date<input type="date" value={form.postedDate ?? ""} onChange={(e) => set("postedDate", e.target.value)} /></label>
            <label>Applied date<input type="date" required value={form.appliedDate} onChange={(e) => set("appliedDate", e.target.value)} /></label>
            <label>Salary range<input value={form.salaryRange ?? ""} onChange={(e) => set("salaryRange", e.target.value)} placeholder="e.g. ₹8–14 LPA" /></label>
            <label className="wide">Job URL<input type="url" value={form.jobUrl ?? ""} onChange={(e) => set("jobUrl", e.target.value)} placeholder="https://…" /></label>
            <label className="wide">Notes<textarea rows={3} value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value)} placeholder="Recruiter name, next steps, follow-up date…" /></label>
          </div>
          <button className="primary" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Add application"}</button>
        </form>
      )}

      <section className="panel">
        <div className="toolbar">
          <h2>Applications <span className="muted">({applications.length} shown)</span></h2>
          <div className="filters">
            <input aria-label="Search applications" placeholder="Search company, title, notes…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select aria-label="Filter by source" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
              <option value="">All sources</option>{SOURCES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select aria-label="Filter by location" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
              <option value="">All locations</option>{locations.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
        </div>

        {loading ? <p className="muted">Loading applications…</p> : applications.length === 0 ? (
          <div className="empty"><h3>No applications match</h3><p>Try clearing a filter, or add a new application.</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Company / role</th><th>Location</th><th>Source</th><th>Status</th><th>Posted</th><th>Applied</th><th>Salary</th><th>Actions</th></tr></thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td><strong>{app.company}</strong><span className="role">{app.title}</span>{app.notes && <span className="notes">{app.notes}</span>}</td>
                    <td>{app.location}</td>
                    <td>{app.source}</td>
                    <td><span className={statusClass[app.status]}>{app.status}</span></td>
                    <td>{app.postedDate ?? "—"}</td>
                    <td>{app.appliedDate}</td>
                    <td>{app.salaryRange ?? "—"}</td>
                    <td className="actions">
                      {app.jobUrl && <a href={app.jobUrl} target="_blank" rel="noreferrer">Job</a>}
                      <button className="ghost" onClick={() => startEdit(app)}>Edit</button>
                      <button className="ghost danger" onClick={() => onDelete(app)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer>Built for Praveen · Next.js + TypeScript frontend · Node + TypeScript API · SQLite storage</footer>
    </main>
  );
}
