# Learnix – Student Learning, Skill Development & Career Preparation Platform

Learnix is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application built for B.Tech students to prepare systematically for software engineering placements. It unifies DSA preparation, daily coding challenges, personalized learning roadmaps, skill tracking, PDF resume ATS analysis, study notes, campus events, daily reminders, analytics, and an RBAC-protected Admin Console.

---

## Key Features

### Student Portal
1. **DSA Preparation (`/dsa`)**: 11 structured topics (Arrays through Dynamic Programming) with interactive subtopic checklists, completion percentages, and curated learning resources.
2. **Daily Coding Problem (`/daily-problem`)**: Dedicated daily challenge (explicitly scheduled by date in IST or deterministic daily rotation across published problems) plus a 14-day history view.
3. **Coding Practice & Workspace (`/problems`, `/problems/:slug`)**: Filterable problem catalog with a split workspace featuring markdown descriptions, Monaco Editor (C++, Java, Python, JavaScript), custom stdin execution, sample & hidden test verdicts via Judge0 CE, and submission history.
4. **Personalized Learning Roadmaps (`/roadmaps`, `/roadmaps/:slug`)**: Onboarding goal selection (Target Career Role & Current Level), role-based recommendations, ordered milestone checklists, and next recommended step tracking.
5. **Skill Development (`/skills`)**: Categorized technical, aptitude, CS core, DevOps, and soft skills with status/percent tracking and tailored recommendations.
6. **Resume Analysis (`/resume`)**: Private PDF resume upload (max 5 MB, MIME + `%PDF-` magic-byte check), rule-based ATS text extraction (`pdf-parse`), section/contact/keyword/impact scoring, prioritized suggestions, and downloadable PDF (`pdfkit`) & JSON reports.
7. **Notes Management (`/notes`)**: Full CRUD notes with markdown support, subject/category filtering, full-text/regex search, and pin-to-top.
8. **Event Management (`/events`)**: Upcoming/past events (Hackathons, Workshops, Competitions, Seminars, Webinars) with deadline and capacity enforcement, registration/cancellation, and personal registration history.
9. **Student Profile Management (`/profile`)**: Personal & academic details, target career preferences, education history, skill tags, social/portfolio links, activity summary, and password change.
10. **Daily Notifications & Reminders (`/notifications`)**: Scheduled `Asia/Kolkata` (`node-cron`) alerts for daily problems, inactive-day streak reminders, upcoming events, and 3-day inactive roadmaps, plus 60-second unread badge polling in the Topbar.
11. **Progress Tracking (`/progress`, `/dashboard`)**: Authoritative server-calculated progress metrics, streaks, XP, difficulty breakdowns, and weekly/monthly activity charts (`recharts`).
12. **Placement & Career Preparation (`/placement`)**: Unified placement readiness score aggregating DSA progress, Placement Roadmap completion, latest Resume ATS score, CS/Aptitude/Soft skills, interview notes, and upcoming drives.

### Admin Dashboard (`/admin/*`)
- Role-based access control (`role: "admin"` enforced server-side and client-side).
- Platform KPIs (`totalStudents`, `activeToday`, `submissionsToday`, content counts) and manual notification job trigger (`POST /api/v1/admin/jobs/run`).
- User management (search, filter, activate/deactivate, role toggle, cascade delete with self-demote/delete protection).
- Full CRUD for Coding Problems (including hidden test cases and `scheduledDate`), DSA Topics, Roadmaps, Skills, Events (with attendee registrations list), and live Activity Feed.

---

## Tech Stack

- **Frontend**: React 18 (Vite), React Router v6, Axios, Context API, Tailwind CSS, `@monaco-editor/react`, `recharts`, `lucide-react`, `react-markdown`.
- **Backend**: Node.js, Express 4, Mongoose (MongoDB), JWT (`jsonwebtoken`), `bcryptjs` (cost 12), `express-validator`, `multer`, `pdf-parse`, `pdfkit`, `node-cron`.
- **Security**: `helmet`, `cors` (env allowlist), `express-rate-limit`, `express-mongo-sanitize`, `morgan`, private non-static PDF storage with `%PDF-` magic-byte validation.
- **Code Execution**: Judge0 CE integration (self-hosted or RapidAPI).
- **Testing**: Jest + Supertest + `mongodb-memory-server` (backend), Vitest + React Testing Library (frontend).

---

## Architecture & Folder Structure

See [architecture.md](./architecture.md) for the detailed architecture breakdown.

```text
Learnix/
  architecture.md
  README.md
  server/
    package.json
    .env.example
    uploads/resumes/         # Gitignored private PDF uploads
    src/
      app.js
      server.js
      config/                # db.js, env.js, judge0.js
      models/                # 15 Mongoose collections
      controllers/
      routes/                # Mounted under /api/v1
      services/              # Business logic, resume analyzer, progress recalculation
      validators/
      middleware/            # auth, role, validate, upload, rateLimiters, error, notFound
      utils/                 # ApiError, asyncHandler, response, dates (IST)
      jobs/                  # dailyNotifications.job.js (Asia/Kolkata)
      seed/                  # seed.js, verifySeedProblems.js, data/*.json
      scripts/               # createAdmin.js
    tests/                   # Jest + Supertest + mongodb-memory-server
  client/
    package.json
    .env.example
    vite.config.js
    tailwind.config.js
    src/
      api/                   # Axios instance + per-module API clients
      context/               # AuthContext, NotificationContext
      components/            # Layout, Sidebar, Topbar, Route guards, UI primitives
      pages/                 # Student pages + pages/admin/*
      hooks/
      utils/
      tests/                 # Vitest + React Testing Library
```

---

## Prerequisites

- **Node.js**: v18.0.0 or higher (tested on v26.13.0)
- **npm**: v9+ (tested on v11.20.0)
- **MongoDB**: Local MongoDB Community Server (`mongodb://127.0.0.1:27017/learnix`) or a MongoDB Atlas connection string.
- **Optional (for live code execution)**: A self-hosted Judge0 CE instance (Docker) or a RapidAPI Judge0 CE subscription key.

---

## Installation & Configuration

### 1. Backend Setup (`server/`)

```bash
cd server
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
```

Edit `server/.env` and set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, and optionally Judge0 variables.

### 2. Frontend Setup (`client/`)

```bash
cd client
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
```

Ensure `VITE_API_URL` points to your backend API (default: `http://localhost:5000/api/v1`).

---

## Environment Variables

### Server (`server/.env`)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `5000` | Express server port |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `MONGO_URI` | Yes | `mongodb://127.0.0.1:27017/learnix` | MongoDB connection string |
| `JWT_SECRET` | Yes (Prod) | dev fallback in non-prod | Secret key for signing JWTs (app exits in production if missing) |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration window |
| `CLIENT_URL` | Yes | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `JUDGE0_API_URL` | Optional | `""` | Base URL for Judge0 CE (returns HTTP 503 on Run/Submit if blank) |
| `JUDGE0_API_KEY` | Optional | `""` | RapidAPI key (`X-RapidAPI-Key`) or self-hosted `X-Auth-Token` |
| `JUDGE0_API_HOST` | Optional | `""` | RapidAPI host header (e.g. `judge0-ce.p.rapidapi.com`) |
| `UPLOAD_DIR` | No | `uploads/resumes` | Private directory for uploaded PDFs |
| `MAX_UPLOAD_MB` | No | `5` | Max PDF resume size in MB |
| `ADMIN_NAME` | For script | `Learnix Admin` | Default name used by `npm run create-admin` |
| `ADMIN_EMAIL` | For script | `admin@learnix.local` | Email used by `npm run create-admin` |
| `ADMIN_PASSWORD` | For script | `""` | Min 8 chars with letters & numbers for `npm run create-admin` |
| `ENABLE_CRON` | No | `true` | Set `false` to disable `node-cron` background jobs |

### Client (`client/.env`)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | No | `http://localhost:5000/api/v1` | Backend API v1 base URL |

---

## Configuring Judge0 Code Execution

Learnix delegates compilation and sandboxed execution for **C++**, **Java**, **Python**, and **JavaScript** to **Judge0 CE**.

### Option A: RapidAPI Judge0 CE
1. Subscribe to Judge0 CE on RapidAPI.
2. Set the following in `server/.env`:
   ```env
   JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
   JUDGE0_API_KEY=your-rapidapi-key
   JUDGE0_API_HOST=judge0-ce.p.rapidapi.com
   ```

### Option B: Self-Hosted Judge0 via Docker
1. Run the official Judge0 CE `docker-compose` stack locally (default port `2358`).
2. Set `server/.env`:
   ```env
   JUDGE0_API_URL=http://localhost:2358
   JUDGE0_API_KEY=
   JUDGE0_API_HOST=
   ```

### Behavior When Unconfigured or Unreachable
Learnix **never fakes execution results or simulates passing submissions**. When `JUDGE0_API_URL` is unset (or Judge0 cannot be reached), `POST /api/v1/submissions/run` and `POST /api/v1/submissions/submit` return **HTTP `503 Service Unavailable`** with a clear configuration message, which is displayed directly in the Coding Workspace console.

---

## Seeding Data & Creating the First Admin

Ensure MongoDB is running and `MONGO_URI` is configured in `server/.env`.

### 1. Seed Curriculum & Practice Data (Idempotent)
Seeds 11 DSA topics, 30 verified coding problems (10 Easy, 12 Medium, 8 Hard), 5 learning roadmaps, 13 skills across 8 categories, and 7 events (with future dates computed relative to the seed timestamp):

```bash
cd server
npm run seed
```

Optional: verify all 30 seeded coding problems' expected outputs against reference JS solutions:

```bash
cd server
npm run verify-seed
```

### 2. Create (or Promote) the First Admin User
Provide `ADMIN_EMAIL` and `ADMIN_PASSWORD` via `server/.env` or CLI flags:

```bash
cd server
npm run create-admin -- --name="Learnix Admin" --email="admin@learnix.local" --password="AdminPassword123"
```

---

## Running the Application

### Development Mode
Run backend and frontend in separate terminals:

```bash
# Terminal 1 – Backend API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 – Frontend Vite App (http://localhost:5173)
cd client
npm run dev
```

Verify database health at `http://localhost:5000/api/v1/health`.

### Production Build

```bash
# Build frontend static bundle into client/dist/
cd client
npm run build

# Start backend in production mode (requires JWT_SECRET in env)
cd ../server
NODE_ENV=production npm start
```

---

## Running Tests

### Backend Tests (Jest + Supertest + `mongodb-memory-server`)
```bash
cd server
npm test
```

### Frontend Tests (Vitest + React Testing Library)
```bash
cd client
npm test
```

---

## API Endpoint Summary (`/api/v1`)

| Module | Endpoints | Access |
| :--- | :--- | :--- |
| **Health** | `GET /health` | Public |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `PUT /auth/change-password` | Public / Auth |
| **Profile** | `GET /profile`, `PUT /profile`, `GET /profile/summary` | Auth |
| **DSA** | `GET /dsa`, `GET /dsa/progress`, `GET /dsa/:slug`, `POST /dsa/:slug/toggle` | Auth |
| **Problems** | `GET /problems`, `GET /problems/daily`, `GET /problems/daily/history`, `GET /problems/:slug` | Auth |
| **Submissions** | `POST /submissions/run`, `POST /submissions/submit`, `GET /submissions/mine`, `GET /submissions/:id` | Auth (Owner) |
| **Roadmaps** | `GET /roadmaps`, `GET /roadmaps/recommendations/next`, `GET /roadmaps/:slug`, `POST /roadmaps/:slug/start`, `POST /roadmaps/:slug/steps/:stepId/toggle` | Auth |
| **Skills** | `GET /skills`, `GET /skills/recommendations`, `POST /skills/:id/progress` | Auth |
| **Resume** | `POST /resume/upload`, `POST /resume/analyze/:resumeId`, `GET /resume`, `GET /resume/analyses`, `GET /resume/analyses/:id`, `GET /resume/analyses/:id/download`, `DELETE /resume/:id` | Auth (Owner) |
| **Notes** | `GET /notes`, `GET /notes/subjects`, `POST /notes`, `GET /notes/:id`, `PUT /notes/:id`, `DELETE /notes/:id` | Auth (Owner) |
| **Events** | `GET /events`, `GET /events/mine`, `GET /events/:id`, `POST /events/:id/register`, `DELETE /events/:id/register` | Auth |
| **Notifications** | `GET /notifications`, `GET /notifications/unread-count`, `PUT /notifications/read-all`, `PUT /notifications/:id/read`, `DELETE /notifications/:id` | Auth (Owner) |
| **Progress** | `GET /progress/overview`, `GET /progress/activity?range=week\|month`, `GET /progress/summary/weekly`, `GET /progress/summary/monthly` | Auth |
| **Admin** | `GET /admin/stats`, `GET /admin/activity`, `POST /admin/jobs/run`, `GET/PUT/DELETE /admin/users`, CRUD `/admin/problems`, `/admin/dsa`, `/admin/roadmaps`, `/admin/skills`, `/admin/events`, `GET /admin/events/:id/registrations` | Admin Only |

---

## Security Notes

- Passwords hashed with `bcryptjs` (cost factor 12); `passwordHash` is excluded from queries (`select: false`).
- `JWT_SECRET` is strictly enforced on startup in `NODE_ENV=production`.
- Token invalidation via `tokenVersion` on logout and password changes.
- `helmet`, `cors` allowlist, `express-mongo-sanitize`, JSON body size caps (`256kb`), and rate limiters (`auth`, `execution`, `upload`, global API).
- Coding problem `hiddenTestCases` (`select: false`) are never returned to clients; hidden case results report only pass/fail status, time, and memory.
- Resume PDFs are validated by MIME type, `.pdf` extension, 5 MB limit, and `%PDF-` magic bytes, stored under random UUID filenames outside static directories, and served/analyzed only after owner verification.
- Markdown content is rendered using `react-markdown` without `dangerouslySetInnerHTML` or raw HTML passthrough.

---

## Troubleshooting

- **`JWT_SECRET environment variable is required in production`**: Set a strong random `JWT_SECRET` in `server/.env` before starting with `NODE_ENV=production`.
- **MongoDB connection failure**: Verify MongoDB is running locally on `27017` or check your Atlas IP allowlist and `MONGO_URI`.
- **Code execution returns 503**: `JUDGE0_API_URL` (and RapidAPI headers if applicable) is not configured or the Judge0 container/service is offline.
- **Scanned PDF fails analysis with 422**: The resume analyzer requires extractable text (at least 80 non-whitespace characters) and rejects image-only/scanned PDFs rather than returning fabricated scores.
- **CORS error in browser**: Ensure `CLIENT_URL` in `server/.env` matches the exact origin of the Vite dev/preview server (e.g., `http://localhost:5173`).

---

## Known Limitations

- **Code execution requires external Judge0**: Local execution without Judge0 is intentionally not simulated; live code execution depends on configuring self-hosted Judge0 or RapidAPI credentials.
- **Scanned/Image PDFs**: `pdf-parse` extracts embedded PDF text and does not run OCR on image-only PDFs.
- **Monaco Editor CDN**: `@monaco-editor/react` loads Monaco editor worker assets from CDN by default on first open in the browser (requires internet access unless bundled locally).
- **Single-instance Cron Scheduling**: `node-cron` runs inside the Node process; multi-replica production deployments should move scheduled jobs to a single worker or distributed scheduler.
#   L e a r n i x 1 2 3  
 #   L e a r n i x  
 #   L e a r n i x 0 1  
 