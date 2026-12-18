import express from "express";
import cors from "cors";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createApplication, deleteApplication, getApplication, getStats, listApplications, seedIfEmpty, updateApplication } from "./db.js";
import { validateApplication } from "./validation.js";

const app = express();
// Render injects PORT; default 10000 in production (single service),
// 4000 for local backend-only development.
const port = Number(process.env.PORT ?? (process.env.NODE_ENV === "production" ? 10000 : 4000));
const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:3000";

app.use(cors({ origin: corsOrigin.split(",").map((s) => s.trim()) }));
app.use(express.json({ limit: "100kb" }));

seedIfEmpty();

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "job-tracker-backend", time: new Date().toISOString() });
});

app.get("/api/stats", (_req, res) => res.json(getStats()));

app.get("/api/applications", (req, res) => {
  const { search, status, source, location } = req.query;
  res.json(listApplications({
    search: typeof search === "string" ? search : undefined,
    status: typeof status === "string" && status ? status : undefined,
    source: typeof source === "string" && source ? source : undefined,
    location: typeof location === "string" && location ? location : undefined,
  }));
});

app.get("/api/applications/:id", (req, res) => {
  const found = getApplication(Number(req.params.id));
  if (!found) return res.status(404).json({ error: "Application not found." });
  return res.json(found);
});

app.post("/api/applications", (req, res) => {
  const { value, errors } = validateApplication(req.body);
  if (!value) return res.status(400).json({ error: "Validation failed.", details: errors });
  return res.status(201).json(createApplication(value));
});

app.put("/api/applications/:id", (req, res) => {
  const { value, errors } = validateApplication(req.body);
  if (!value) return res.status(400).json({ error: "Validation failed.", details: errors });
  const updated = updateApplication(Number(req.params.id), value);
  if (!updated) return res.status(404).json({ error: "Application not found." });
  return res.json(updated);
});

app.delete("/api/applications/:id", (req, res) => {
  if (!deleteApplication(Number(req.params.id))) return res.status(404).json({ error: "Application not found." });
  return res.status(204).send();
});

app.use("/api", (_req, res) => res.status(404).json({ error: "Route not found." }));

// Single-service deployment: serve the Next.js static export for all
// non-API routes when it exists (STATIC_DIR, or frontend/out next to the
// repo layout). Local backend-only dev without a frontend build is
// unaffected.
const here = dirname(fileURLToPath(import.meta.url)); // backend/dist
const staticCandidates = [
  process.env.STATIC_DIR,
  resolve(here, "../../frontend/out"), // repo / Docker layout
  resolve(process.cwd(), "frontend/out"),
  resolve(process.cwd(), "../frontend/out"),
].filter((p): p is string => Boolean(p));
const staticDir = staticCandidates.find((p) => existsSync(join(p, "index.html")));

if (staticDir) {
  app.use(express.static(staticDir));
  app.get("*", (_req, res) => res.sendFile(join(staticDir, "index.html")));
  console.log(`Serving frontend static export from ${staticDir}`);
} else {
  app.use((_req, res) => res.status(404).json({ error: "Route not found." }));
}

app.listen(port, () => {
  console.log(`Job tracker listening on http://localhost:${port}`);
});
