# Application workflow

This document describes how the GEN AI Interview App works end to end: user flow, API flow, data storage, and how to get from local development to GitHub and a hosted deploy.

## High-level architecture

```text
┌─────────────────┐     HTTP + cookies      ┌──────────────────────┐
│  React (Vite)   │ ───────────────────────▶│  Express API         │
│  localhost:5173 │                         │  localhost:3000      │
│  /login         │                         │  /api/auth/*         │
│  /register      │                         │  /api/interview/*    │
│  /              │                         └──────────┬───────────┘
│  /interview/:id │                                    │
└─────────────────┘                                    │
                                                       ▼
                                            ┌──────────────────────┐
                                            │  MongoDB (Mongoose)  │
                                            │  users               │
                                            │  interviewreports    │
                                            │  blacklisttokens     │
                                            └──────────────────────┘
                                                       ▲
┌─────────────────┐                                    │
│ Groq API        │◀── JSON response (Zod validation) ─┘
└─────────────────┘
        ▲
        │ HTML → PDF (Puppeteer)
┌─────────────────┐
│ Chromium        │
└─────────────────┘
```

## User workflow

1. **Register** at `/register` with username, email, and password.
2. **Login** at `/login`. The API hashes the password with bcrypt, signs a JWT, and stores it in an HTTP-only cookie.
3. **Home** (`/`) is protected. The user pastes a job description and either provides a short self description, uploads a PDF resume (up to 5 MB), or does both.
4. The backend extracts resume text (`pdf-parse`) when a PDF is supplied, calls Groq to produce a structured interview report, validates the response with Zod, and saves it in MongoDB.
5. The user opens `/interview/:interviewId` to view match score, technical and behavioral questions, skill gaps, and a day-by-day preparation plan.
6. Optionally the user generates a **resume PDF** (Groq HTML + Puppeteer).
7. **Logout** clears the cookie and adds the JWT to the blacklist collection so it cannot be reused.

## Auth API workflow

| Method | Path | Access | What it does |
|--------|------|--------|----------------|
| POST | `/api/auth/register` | Public | Create user, hash password |
| POST | `/api/auth/login` | Public | Verify credentials, set JWT cookie |
| GET | `/api/auth/logout` | Public | Clear cookie, blacklist token |
| GET | `/api/auth/get-me` | Private | Return current user from JWT |

Private routes use `auth.middleware.js`: read cookie → reject if token is blacklisted → verify JWT → attach `req.user`.

## Interview API workflow

| Method | Path | Access | What it does |
|--------|------|--------|----------------|
| POST | `/api/interview/` | Private | Multipart: resume file + job/self description → AI report |
| GET | `/api/interview/` | Private | List current user's reports (summary fields) |
| GET | `/api/interview/report/:interviewId` | Private | Full report owned by the logged-in user |
| POST | `/api/interview/resume/pdf/:interviewReportId` | Private | Generate and download a resume PDF |

## Data flow (generate report)

```text
Browser
  │  FormData (jobDescription, selfDescription, optional PDF resume)
  ▼
POST /api/interview/  + JWT cookie
  │  multer (memory) → pdf-parse → text
  ▼
ai.service.generateInterviewReport()
  │ Groq JSON response + Zod validation
  ▼
interviewReportModel.create({ user, resume, selfDescription, jobDescription, ...ai })
  ▼
JSON 201 { interviewReport }
```

## Database architecture

MongoDB is accessed only through Mongoose (`Backend/src/config/database.js`) using `MONGO_URI`.

### Entity relationship diagram

```mermaid
erDiagram
    users ||--o{ InterviewReport : "owns"
    users ||--o{ blacklistToken : "logout tokens"

    users {
        ObjectId _id PK
        string username UK
        string email UK
        string password "bcrypt hash"
    }

    InterviewReport {
        ObjectId _id PK
        ObjectId user FK
        string title
        string jobDescription
        string resume
        string selfDescription
        number matchScore "0-100"
        array technicalQuestions
        array behavioralQuestions
        array skillGaps
        array preparationPlan
        date createdAt
        date updatedAt
    }

    blacklistToken {
        ObjectId _id PK
        string token
        date createdAt
        date updatedAt
    }
```

### Collections and fields

**`users`** (`user.model.js`)

- `username` — unique, required
- `email` — unique, required
- `password` — required, stored hashed

**`interviewreports`** (`interviewReport.model.js`) — Mongoose model name `InterviewReport`, ref `users`

- `jobDescription` (required)
- `resume` (extracted PDF text)
- `selfDescription`
- `matchScore` (0–100)
- `title` (job title from AI, required)
- `technicalQuestions[]` — `{ question, intention, answer }`
- `behavioralQuestions[]` — `{ question, intention, answer }`
- `skillGaps[]` — `{ skill, severity: low | medium | high }`
- `preparationPlan[]` — `{ day, focus, tasks[] }`
- `user` — ObjectId → `users`
- `createdAt` / `updatedAt`

**`blacklisttokens`** (`blacklist.model.js`)

- `token` — JWT string after logout
- `createdAt` / `updatedAt`

### Indexes / uniqueness

- `users.username` unique
- `users.email` unique
- Interview reports are queried by `_id` + `user` so a user can only read their own reports

## Local development workflow

1. Install Node.js 18+.
2. Create `Backend/.env` (never commit it):

```env
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/<db>
JWT_SECRET=<long-random-string>
GROQ_API_KEY=<groq-api-key>
GROQ_MODEL=openai/gpt-oss-120b
```

3. Backend:

```bash
cd Backend
npm install
npm run dev
```

Server listens on port **3000**.

4. Frontend (second terminal):

```bash
cd Frontend
npm install
npm run dev
```

Vite serves on **5173**. CORS is currently set to `http://localhost:5173` with credentials.

## GitHub workflow (push)

1. Confirm `.gitignore` is present so `node_modules`, `.env`, and `keys.md` are not committed.
2. Rotate any keys that were ever stored in `keys.md` or a committed `.env`.
3. Initialize and push:

```bash
git init
git add .
git status
git commit -m "Initial commit: GEN AI Interview App"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

## Deploy workflow (suggested split)

Typical hosting for this stack:

| Layer | Suggested host | Notes |
|-------|----------------|-------|
| Frontend | Vercel or Netlify | `cd Frontend && npm run build`, publish `dist` |
| Backend | Render, Railway, or Fly.io | Node start: `node server.js` from `Backend/` |
| Database | MongoDB Atlas | Same `MONGO_URI` as production env |

Production checklist:

- Set `MONGO_URI`, `JWT_SECRET`, `GROQ_API_KEY`, and optionally `GROQ_MODEL` as **host secrets/config**, not files in git.
- Update backend CORS origin from `http://localhost:5173` to the real frontend URL (code change when you deploy).
- Point frontend axios `baseURL` from `http://localhost:3000` to the real API URL.
- Puppeteer needs Chromium on the backend host (or a compatible headless browser). Confirm the platform supports it for PDF generation.
- Use HTTPS so the JWT cookie is sent securely.

No application source files are required to change for documentation-only GitHub setup; CORS and API base URL **must** be updated before a public production deploy will work.
