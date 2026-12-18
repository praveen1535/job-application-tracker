# Job Application Tracker

A full-stack app for tracking Praveen's Java Backend / Full Stack job search in Hyderabad and Bengaluru, across LinkedIn, Naukri and company portals.

## Architecture

- **Frontend** (`frontend/`): Next.js 15 (App Router) + React 19 + TypeScript. Dashboard with totals by status, source and location; searchable/filterable application list; add/edit/delete form.
- **Backend** (`backend/`): Node.js + TypeScript + Express REST API with validation and CORS.
- **Database**: SQLite via Node's built-in `node:sqlite` (Node 22.5+; developed on Node 24). No external services needed. The database file is created automatically at `backend/data/job-tracker.db` and seeded on first run with recent real applications (Vanguard, Amadeus, athenahealth, NCR Atleos, Phenom, DoorDash India, plus Empower as Blocked).

## How to run

### 1. Backend (port 4000)

```bash
cd backend
npm install
npm run dev        # development (tsx watch)
# or production:
npm run build && npm start
```

### 2. Frontend (port 3000)

```bash
cd frontend
npm install
npm run dev        # development
# or production:
npm run build && npm start
```

Then open http://localhost:3000. The frontend calls the backend at `NEXT_PUBLIC_API_URL` (default `http://localhost:4000`).

## Environment variables

Backend (`backend/.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | API port |
| `DATABASE_PATH` | `./data/job-tracker.db` | SQLite file location |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed frontend origin(s), comma-separated |

Frontend (`frontend/.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Backend API base URL |

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/api/stats` | Totals by status, source and location |
| GET | `/api/applications` | List applications. Query filters: `search`, `status`, `source`, `location` |
| GET | `/api/applications/:id` | One application |
| POST | `/api/applications` | Create (JSON body, validated) |
| PUT | `/api/applications/:id` | Replace/update |
| DELETE | `/api/applications/:id` | Delete |

Application fields: `company`, `title`, `location`, `source` (`LinkedIn` \| `Naukri` \| `Portal`), `status` (`Applied` \| `Assessment` \| `Interview` \| `Offer` \| `Rejected` \| `Blocked`), `postedDate` (YYYY-MM-DD, optional), `appliedDate` (YYYY-MM-DD), `salaryRange` (optional), `jobUrl` (optional, must be a valid URL), `notes` (optional).

Example:

```bash
curl -X POST http://localhost:4000/api/applications \
  -H 'Content-Type: application/json' \
  -d '{"company":"Example","title":"Java Backend Developer","location":"Hyderabad","source":"LinkedIn","status":"Applied","appliedDate":"2026-12-18"}'
```

## Deploy to Render (single free web service, one URL)

The app deploys as **one** Render web service: the Express backend serves
the API under `/api` (plus `/health`) and the built Next.js frontend
(static export) for every other route, on `process.env.PORT`
(default `10000` in production). Frontend API calls are same-origin
(`NEXT_PUBLIC_API_URL` is empty in the production build), so no CORS or
second service is needed.

### Option A — Blueprint (recommended)

1. Push this repo to GitHub/GitLab.
2. Render Dashboard → **New → Blueprint** → connect the repo.
   Render reads `render.yaml`: one **free** Docker web service,
   health check `/health`, `NODE_ENV=production`.
3. Apply the blueprint and wait for the deploy; Render gives you the
   `https://<name>.onrender.com` URL.

### Option B — Manual Docker service

Render Dashboard → **New → Web Service** → connect the repo, then:

| Setting | Value |
|---|---|
| Runtime | Docker |
| Dockerfile path | `./Dockerfile` |
| Plan | Free |
| Health check path | `/health` |
| Env vars | `NODE_ENV=production` (Render injects `PORT`; don't override it) |

### Option C — Manual Node service (no Docker)

| Setting | Value |
|---|---|
| Runtime | Node |
| Build command | `npm run build` |
| Start command | `npm start` |
| Plan | Free |
| Health check path | `/health` |
| Env vars | `NODE_ENV=production` |

The root `package.json` build script installs and builds the frontend
static export and the backend; `npm start` runs the combined server.

### ⚠️ SQLite on Render free tier is ephemeral

The free tier has no persistent disk, so `job-tracker.db` lives on
ephemeral storage: **data added at runtime is lost on every restart,
redeploy or spin-down**, and the database is recreated and re-seeded
with the 7 seed applications on each start. That's fine for a demo /
personal tracker you re-seed, but for durable data either attach a
Render persistent disk (paid) with `DATABASE_PATH` pointing at it, or
migrate to Render Postgres (free tier available with its own limits).

Also note: free web services spin down after inactivity, so the first
request after idle can take ~a minute.

## Notes

- Single-user app: no authentication. Anyone with the deployed URL can
  view and edit the data — add auth before sharing it widely.
- To reset local data, stop the backend and delete
  `backend/data/job-tracker.db`; it will be recreated and re-seeded on
  next start.
