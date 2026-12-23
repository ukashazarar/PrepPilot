# PrepPilot — AI-Powered Interview Preparation Platform

PrepPilot is a MERN-stack web application that helps candidates prepare for technical interviews using AI. Users can submit a target job description along with their resume or a self-description, and the application generates a personalized interview preparation report.

The report includes a job match score, technical questions with model answers and explanations, behavioral questions, identified skill gaps, and a personalized learning roadmap. Users can also download their generated report as a PDF.

**Live Demo:** https://preppilotuza.vercel.app/login

---

## Features

- **User Authentication:** Register, login, and logout using JWT-based authentication with HTTP-only cookies.
- **Protected Routes:** Authenticated access to the interview preparation and report pages.
- **Resume Upload:** Upload a PDF resume for extracting candidate information.
- **Self-Description Support:** Generate a preparation report using a self-description when a resume is unavailable.
- **AI-Powered Report Generation:** Generate personalized interview preparation reports using the Groq API.
- **Technical Questions:** Get role-specific technical questions with intentions and model answers.
- **Behavioral Questions:** Prepare for behavioral and experience-based interview questions.
- **Skill Gap Analysis:** Identify skills that need improvement based on the job requirements and candidate profile.
- **Personalized Roadmap:** Get a structured learning roadmap for interview preparation.
- **Match Score:** View an AI-generated estimate of how closely the candidate profile matches the target role.
- **PDF Export:** Download the generated interview preparation report as a PDF using Puppeteer.
- **Persistent Reports:** Store and retrieve generated reports using MongoDB.

---

## Screenshots

### 1. Interview Preparation Form

Users enter the target job description and provide their profile through a PDF resume or a self-description.

![Interview Preparation Form](docs/screenshots/interview-plan.webp)

### 2. Generated Interview Report

The generated report presents technical questions, behavioral questions, a match score, skill gaps, and a preparation roadmap.

![Generated Interview Report](docs/screenshots/generated-report.webp)

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, React Router, Axios, Sass |
| Backend | Node.js, Express.js 5 |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt, HTTP-only Cookies |
| AI Integration | Groq Chat Completions API |
| AI Response Validation | Zod |
| Resume Processing | Multer, pdf-parse |
| PDF Generation | Puppeteer |
| Testing | Node.js Test Runner, Assert |

---

## Application Architecture

PrepPilot follows a client-server architecture. The React frontend communicates with the Express REST API, which handles authentication, report generation, database operations, and PDF downloads.

### High-Level Architecture

```mermaid
flowchart TD
    A[React + Vite Frontend] --> B[Express REST API]

    B --> C[Authentication Middleware]
    C --> D[Controllers]

    D --> E[MongoDB with Mongoose]
    D --> F[Resume Processing]
    F --> G[PDF Text Extraction]

    D --> H[Groq AI Service]
    H --> I[Zod Response Validation]
    I --> E

    D --> J[Puppeteer PDF Generation]
    J --> A
```

### Interview Report Generation Flow

1. The user enters a job description and provides a resume PDF or self-description.
2. The frontend sends the information to the backend using a multipart form request.
3. Multer handles the uploaded PDF, and `pdf-parse` extracts its text when a resume is provided.
4. The backend sends the job description and candidate information to the Groq AI API.
5. The AI-generated response is validated and processed using Zod.
6. The generated interview report is saved in MongoDB.
7. The frontend displays the report to the user.
8. Users can request a downloadable PDF version of the report.

### Authentication Flow

- Users register and log in through the authentication API.
- Passwords are hashed using bcrypt.
- JWT tokens are managed through HTTP-only cookies.
- Protected backend routes verify the authenticated user.
- Logout invalidates the token through the token blacklist mechanism.

---

## Project Structure

```text
PrepPilot/
│
├── Backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── app.js
│   │
│   ├── test/
│   │   └── regression.test.js
│   │
│   ├── package.json
│   └── server.js
│
├── Frontend/
│   ├── src/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   └── interview/
│   │   ├── components/
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   └── package.json
│
├── docs/
│   └── screenshots/
│       ├── interview-plan.webp
│       └── generated-report.webp
│
├── .gitignore
├── README.md
└── WORKFLOW.md
```

---

## Database Design

PrepPilot uses MongoDB with Mongoose for data persistence.

The main collections are:

| Collection | Purpose |
|---|---|
| Users | Stores registered user information and hashed passwords. |
| InterviewReports | Stores AI-generated interview preparation reports associated with users. |
| BlacklistTokens | Stores invalidated authentication tokens during logout. |

### Relationships

- One user can have multiple interview reports.
- Each interview report is associated with its owner through a user reference.
- Blacklisted tokens are used to invalidate logged-out sessions.

---

## Getting Started

Follow these instructions to run PrepPilot locally.

### Prerequisites

Make sure you have the following installed:

- Node.js 18 or later
- npm
- MongoDB Atlas account or local MongoDB instance
- Groq API key

### 1. Clone the Repository

```bash
git clone https://github.com/ukashazarar/PrepPilot.git
cd PrepPilot
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd Backend
npm install
```

Create a `.env` file inside the `Backend` directory:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
```

Replace the placeholder values with your actual credentials.

Start the backend development server:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:3000
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd Frontend
npm install
```

Create a `.env` file inside the `Frontend` directory:

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend development server:

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

Open the frontend URL in your browser to use PrepPilot.

---

## Testing

The backend includes focused regression tests for important application behavior and previously identified issues.

Run the backend tests using:

```bash
npm test --prefix Backend
```

The regression test suite covers:

1. Ownership verification when downloading interview report PDFs.
2. Interview report generation without a resume when a self-description is provided.
3. Validation when both resume and self-description are missing.
4. Avoiding sensitive request-body logging during successful login.
5. Groq response processing, title mapping, and malformed response handling.
6. PDF upload type validation.
7. Resume upload size validation.

### Frontend Production Build

To verify the frontend production build:

```bash
npm run build --prefix Frontend
```

---

## AI-Assisted Development Experience — Code0

During this development, I used **Code0**, an AI coding assistant integrated into VS Code, to understand, audit, improve, and test the existing MERN application.

Instead of relying on AI-generated changes blindly, I reviewed the relevant code, examined the changes, and independently verified important outcomes through regression tests, production builds, and local application testing.

### Specific Tasks Performed Using Code0

**1. Full-Stack Architecture Audit**

- Used Code0 to understand the existing frontend and backend architecture.
- Traced the authentication flow, API communication, MongoDB models, and AI report-generation process.
- Identified how resume processing, Groq integration, and PDF generation work together.

**2. Backend Security and Reliability Improvements**

- Identified a missing ownership check in the PDF download controller and improved it so users can download only their own reports.
- Removed authentication request-body logging that could expose sensitive information such as passwords.
- Improved resume upload validation by enforcing PDF-only uploads and a 5 MB size limit.
- Preserved the option to generate reports using a self-description without uploading a resume.

**3. AI Integration, Frontend Error Handling, and Regression Testing**

- Improved Groq response processing and Zod-based validation, including safer handling of malformed AI responses.
- Improved frontend error handling during report generation and report retrieval.
- Added seven backend regression tests to verify important application behavior and prevent regressions.
- Updated the project documentation to reflect the actual Groq-based implementation and PDF upload requirements.

### Independent Verification

After implementing the changes with Code0 assistance, I independently performed the following checks:

- Executed the backend regression test suite: **7 tests passed, 0 failed**.
- Executed the frontend production build successfully.
- Ran the application locally and manually checked its functionality.
- Reviewed the modified files and Git changes before preparing the assessment submission.

**My takeaway:** Code0 helped me understand an existing codebase faster and identify areas requiring improvement. Reviewing the implementation, understanding the changes, and verifying the results were important parts of the development process.

---

## Important Notes

- Resume uploads are restricted to PDF files.
- The application supports report generation through a self-description when a resume is not available.
- A valid Groq API key and MongoDB connection are required for backend functionality.
- Keep environment variables and API credentials private.
- Never commit `.env`, API keys, or other sensitive credentials to GitHub.

---

## Deployment

The application is deployed using:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |
| AI Service | Groq API |

The frontend uses the `VITE_API_URL` environment variable to configure the backend API URL.

For production deployment, configure the required backend environment variables on the hosting platform and set the frontend `VITE_API_URL` to the deployed backend URL.

---

## License

This project is licensed under the ISC License.
