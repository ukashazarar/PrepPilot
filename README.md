# GEN AI Interview App

AI-assisted interview preparation: upload a resume, add a job description and a short self-intro, and get a structured report (match score, technical and behavioral questions, skill gaps, and a study plan). Optional resume PDF export is generated with Gemini + Puppeteer.

This repository is a **Node.js** full-stack app (Express + React). It is ready to push to GitHub. Keep secrets out of git (see `.gitignore`).

## Features

- User register / login / logout with JWT in HTTP-only cookies
- Protected home and report pages
- Resume PDF text extraction
- Gemini-generated interview report stored in MongoDB
- Resume PDF download

## Tech stack

| Layer | Stack |
|-------|--------|
| Frontend | React 19, Vite, React Router, Axios, Sass |
| Backend | Express 5, Mongoose, JWT, bcrypt, Multer, pdf-parse, Puppeteer |
| AI | Google GenAI (`gemini-3.5-flash-lite`) + Zod structured output |
| Database | MongoDB |

## Repository layout

```text
GEN_AI_Interview_app/
├── Backend/          Express API (port 3000)
├── Frontend/         Vite + React (port 5173)
├── requirements.txt  Human-readable dependency list (install with npm)
├── WORKFLOW.md       User, API, DB, GitHub, and deploy workflows
├── .gitignore
└── README.md
```

## Database architecture

MongoDB collections used by the app:

```mermaid
erDiagram
    users ||--o{ InterviewReport : owns
    users ||--o{ blacklistToken : logout

    users {
        ObjectId _id
        string username
        string email
        string password
    }

    InterviewReport {
        ObjectId _id
        ObjectId user
        string title
        string jobDescription
        string resume
        string selfDescription
        number matchScore
        array technicalQuestions
        array behavioralQuestions
        array skillGaps
        array preparationPlan
    }

    blacklistToken {
        ObjectId _id
        string token
    }
```

- **users** — username, email (unique), hashed password  
- **InterviewReport** — report payload plus `user` ObjectId reference  
- **blacklistToken** — JWTs invalidated on logout  

Full field lists and API flow: **[WORKFLOW.md](./WORKFLOW.md)**.

## Prerequisites

- Node.js 18 or later
- MongoDB Atlas (or local MongoDB)
- Google Gemini API key

## Quick start

### 1. Backend environment

Create `Backend/.env` (this file is gitignored):

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GOOGLE_GENAI_API_KEY=your_gemini_api_key
```

### 2. Install and run backend

```bash
cd Backend
npm install
npm run dev
```

API: `http://localhost:3000`

### 3. Install and run frontend

```bash
cd Frontend
npm install
npm run dev
```

UI: `http://localhost:5173`

Dependencies are also listed in `requirements.txt`. This is **not** a Python project — use `npm install` in `Backend/` and `Frontend/`, not `pip`.

## Main routes

**Frontend**

- `/register`, `/login`
- `/` — create interview (protected)
- `/interview/:interviewId` — view report (protected)

**Backend**

- `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/logout` · `GET /api/auth/get-me`
- `POST /api/interview/` · `GET /api/interview/` · `GET /api/interview/report/:interviewId`
- `POST /api/interview/resume/pdf/:interviewReportId`

## Push to GitHub

```bash
git init
git add .
git status
git commit -m "Initial commit: GEN AI Interview App"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

Do **not** commit `.env`, `keys.md`, or `node_modules`. They are listed in `.gitignore`. If those files were ever shared, rotate MongoDB, JWT, and Gemini keys before going live.

## Deploy (overview)

1. **MongoDB Atlas** — create a cluster and allow the backend host IP (or `0.0.0.0/0` only if you accept the risk).
2. **Backend** — deploy the `Backend/` folder (Render / Railway / Fly). Start command: `node server.js`. Set the same env vars as `.env`.
3. **Frontend** — deploy `Frontend/` (Vercel / Netlify). Build: `npm run build`, output: `dist`.
4. Before production traffic works you must point CORS and the frontend API `baseURL` at the live domains (currently hardcoded to localhost). See WORKFLOW.md.

## License

ISC (see `Backend/package.json`).
