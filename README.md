# BriefReady

**Turn unclear requests into clear project briefs.**

BriefReady is a full-stack web application built by **Team Tech Novas** that helps freelancers and small software development teams convert vague, unstructured client messages into clear, actionable project briefs.

- **Live Application:** https://brief-ready-sigma.vercel.app
- **Backend API:** https://briefready-34iw.onrender.com
- **GitHub Repository:** https://github.com/sahasrareddy225/BriefReady

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Our Solution](#our-solution)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture and Request Workflow](#system-architecture-and-request-workflow)
- [Project Folder Structure](#project-folder-structure)
- [Local Installation and Setup](#local-installation-and-setup)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Deployment](#deployment)
- [Team Members and Responsibilities](#team-members-and-responsibilities)
- [Screenshots](#screenshots)
- [Future Enhancements](#future-enhancements)

---

## Problem Statement

Freelancers and small engineering teams frequently receive initial project inquiries as brief, informal emails, chat messages, or call notes (for example: *"Build a modern website quickly..."*). These requests often mix concrete goals with vague expectations while omitting critical scope details such as integrations, timelines, budgets, and content ownership. Clarifying everything manually before kickoff slows down scoping and increases the risk of scope creep.

---

## Our Solution

BriefReady takes raw client request text, analyzes it with the Google Gemini API using structured JSON output, validates the response schema with Zod, and presents the results in a focused workspace where teams can review gaps, inspect supporting excerpts from the original message, refine the drafted project brief, manage a deliverables checklist, and copy prioritised follow-up questions for the client.

---

## Key Features

- **Project Request Analysis:** Paste any raw client message into the input workspace (or load a sample request) with live character counting, loading state feedback, and clear error handling.
- **Confirmed, Unclear, and Missing Requirement Classification:** Separates explicitly stated needs, ambiguous items that need scope definition, and critical details omitted from the request.
- **Supporting Evidence from Original Requests:** Extracts short verbatim phrases from the client's original text, tags each with its requirement category (`confirmed`, `unclear`, or `missing`), and verifies on the backend that excerpts map back to the submitted request.
- **Editable Project Brief:** Generates a structured brief grounded in confirmed details (with assumptions explicitly separated) that users can edit directly and reset to the generated version at any time.
- **Deliverables Checklist:** Provides an interactive checklist where users can toggle completion status, edit item wording inline, add new deliverables, and remove items.
- **Prioritised Client Questions:** Orders follow-up questions by priority (`High`, `Medium`, `Low`) alongside a short rationale explaining why each answer impacts scope, cost, or architecture.
- **One-Click Copy Functionality:** Includes dedicated **Copy Brief** and **Copy Questions** buttons with confirmation feedback for sharing output via email or chat.

---

## Technology Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| Frontend | React.js (`^19.3.1`), Vite (`^8.4.0`) | JavaScript & JSX single-page application |
| Styling | Tailwind CSS (`^4.3.5`) | Configured with `@tailwindcss/vite` |
| Backend | Node.js, Express.js (`^5.3.0`) | ES module REST API with `cors` and `dotenv` |
| AI Integration | Google Gemini API (`@google/genai` `^3.7.0`) | Structured JSON output (default model: `gemini-3.5-flash-lite`) |
| Validation | Zod (`^4.6.7`) | Request payload validation and AI response schema enforcement |
| Version Control | Git & GitHub | Source control and collaboration |
| Hosting | Vercel (Frontend), Render (Backend) | Separate frontend and backend deployments |

---

## System Architecture and Request Workflow

```text
+---------------------------+        POST /api/brief/analyze         +----------------------------------+
|   React + Vite Frontend   | -------------------------------------> |     Express.js Backend API       |
|  (src/services/briefApi)  | <------------------------------------- | (briefRoutes -> briefController) |
+---------------------------+         Validated JSON Response        +----------------------------------+
                                                                                      |
                                                                                      v
                                                                     +----------------------------------+
                                                                     |          geminiService.js        |
                                                                     |  1. GoogleGenAI generateContent  |
                                                                     |  2. Zod briefAnalysisSchema      |
                                                                     |  3. Verbatim evidence check      |
                                                                     +----------------------------------+
```

1. **User Input:** The user enters a client message in `RequestInputSection.jsx` and submits **Analyze Request**.
2. **Frontend Request:** `briefApi.js` validates that the input is non-empty and sends a `POST` request with `{ "requestText": "..." }` to `${VITE_API_BASE_URL}/api/brief/analyze`.
3. **Backend Validation:** `briefController.js` validates `requestText` with Zod (must be a trimmed non-empty string up to `10,000` characters). Invalid payloads return HTTP `400`.
4. **AI Generation & Verification:** `geminiService.js` invokes `GoogleGenAI.models.generateContent()` with `responseMimeType: "application/json"` and `responseJsonSchema` derived via `z.toJSONSchema(briefAnalysisSchema)`.
5. **Post-Processing:** The backend parses the JSON, validates all seven output sections against `briefAnalysisSchema`, and checks that `supportingEvidence` phrases appear in the original `requestText`. Malformed or incomplete outputs are rejected rather than replaced with fallback data.
6. **Interactive Workspace:** The frontend renders the response inside `ResultsSection.jsx`, allowing the user to edit the brief, manage the deliverables checklist, and copy the brief or client questions.

---

## Project Folder Structure

```text
BriefReady/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   │   └── briefController.js    # Validates requestText and invokes Gemini service
│   │   ├── middleware/
│   │   │   └── errorHandler.js       # 404 and centralized JSON error responses
│   │   ├── routes/
│   │   │   └── briefRoutes.js        # Defines POST /api/brief/analyze
│   │   ├── services/
│   │   │   └── geminiService.js      # GoogleGenAI integration, Zod schema, error mapping
│   │   ├── app.js                    # Express app, CORS, JSON parser, /api/health
│   │   └── server.js                 # Loads dotenv and starts HTTP server
│   ├── .env.example                  # Backend environment variable template
│   ├── .gitignore
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AnalysisListCard.jsx  # Confirmed, Unclear, and Missing cards
│   │   │   ├── ClientQuestionsCard.jsx
│   │   │   ├── CopyButton.jsx
│   │   │   ├── DeliverablesChecklist.jsx
│   │   │   ├── EditableBriefCard.jsx
│   │   │   ├── Header.jsx
│   │   │   ├── RequestInputSection.jsx
│   │   │   ├── ResultsSection.jsx
│   │   │   └── SupportingPhrasesCard.jsx
│   │   ├── data/
│   │   │   └── sampleBrief.js        # Sample request text for "Load Sample Request"
│   │   ├── services/
│   │   │   └── briefApi.js           # Fetch client for /api/brief/analyze
│   │   ├── App.jsx
│   │   ├── index.css                 # Tailwind CSS v4 import
│   │   └── main.jsx
│   ├── .env.example                  # Frontend environment variable template
│   ├── .gitignore
│   ├── .oxlintrc.json
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/
│   └── screenshots/                  # Application screenshots for README
└── README.md
```

---

## Local Installation and Setup

### Prerequisites

- **Node.js** (v18 or later recommended) and **npm**
- A **Google Gemini API key**

> **Important:** Backend and frontend dependencies are managed separately. Install backend packages inside `backend/` and frontend packages inside `frontend/`. Never commit `.env` files to version control, and keep `GEMINI_API_KEY` strictly inside `backend/.env`.

### 1. Clone the Repository

```bash
git clone https://github.com/sahasrareddy225/BriefReady.git
cd BriefReady
```

### 2. Backend Setup (`backend/`)

```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example` and add your Gemini API key:

```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

Start the backend server (development with `nodemon`, or `npm start` for standard execution):

```bash
npm run dev
```

The API will run at `http://localhost:5000`.

### 3. Frontend Setup (`frontend/`)

Open a new terminal from the repository root:

```bash
cd frontend
npm install
```

Optionally create `frontend/.env` from `frontend/.env.example` (defaults to `http://localhost:5000` if omitted):

```env
VITE_API_BASE_URL=http://localhost:5000
```

Start the Vite development server:

```bash
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

#### Additional Frontend Scripts

```bash
npm run lint     # Run oxlint checks
npm run build    # Build production assets into frontend/dist/
npm run preview  # Preview the production build locally
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Yes | — | Google Gemini API key (server-side only; never expose to the frontend) |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model ID passed to `ai.models.generateContent()` |
| `PORT` | No | `5000` | Port the Express server listens on |
| `NODE_ENV` | No | `development` | Node runtime environment |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Allowed frontend origin(s); supports comma-separated URLs |

### Frontend (`frontend/.env`)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | No | `http://localhost:5000` | Base URL of the BriefReady backend API |

---

## API Documentation

### `GET /api/health`

Verifies that the backend service is running.

**Response (`200 OK`):**

```json
{
  "status": "ok",
  "service": "briefready-backend",
  "timestamp": "2026-12-06T13:23:57.054Z"
}
```

---

### `POST /api/brief/analyze`

Analyzes a raw client project request using Gemini and returns a Zod-validated project brief breakdown.

**Request Headers:**

```text
Content-Type: application/json
```

**Sample Request Body:**

```json
{
  "requestText": "Hi, we need a modern website quickly for our dental clinic. Patients should see services, meet doctors, and book appointments online. Needs to work well on phones and Google."
}
```

**Sample Response (`200 OK`):**

```json
{
  "confirmedRequirements": [
    "Build a website for a dental clinic",
    "Display clinic services",
    "Display doctor profiles",
    "Allow online appointment booking",
    "Mobile-friendly layout",
    "Search engine friendly"
  ],
  "unclearRequirements": [
    "Scope and integration method for online appointment booking",
    "Definition of target timeline (\"quickly\")"
  ],
  "missingRequirements": [
    "Budget range",
    "Target launch date",
    "Domain and hosting details",
    "Content and image ownership"
  ],
  "supportingEvidence": [
    {
      "phrase": "a modern website quickly for our dental clinic",
      "category": "confirmed",
      "note": "Confirms the client needs a website for a dental clinic."
    }
  ],
  "projectBrief": "Project Brief: Dental Clinic Website\n\nObjective: ...",
  "deliverablesChecklist": [
    {
      "id": "del-1",
      "text": "Mobile-responsive website UI design"
    }
  ],
  "clientQuestions": [
    {
      "id": "q-1",
      "priority": "High",
      "question": "Should online appointment booking integrate with existing clinic software or submit requests via email?",
      "rationale": "Determines backend complexity, timeline, and cost."
    }
  ],
  "meta": {
    "aiIntegrated": true,
    "model": "gemini-3.5-flash-lite",
    "timestamp": "2026-12-06T13:24:02.084Z"
  }
}
```

**Response Field Reference:**

| Field | Type | Description |
| :--- | :--- | :--- |
| `confirmedRequirements` | `string[]` | Requirements explicitly stated in `requestText` |
| `unclearRequirements` | `string[]` | Mentioned items lacking sufficient technical or scope detail |
| `missingRequirements` | `string[]` | Important project information omitted by the client |
| `supportingEvidence` | `object[]` | Verbatim phrases from `requestText` with `phrase`, `category` (`confirmed` \| `unclear` \| `missing`), and `note` |
| `projectBrief` | `string` | Editable project brief grounded in confirmed details, with assumptions marked separately |
| `deliverablesChecklist` | `object[]` | Practical project deliverables (`id`, `text`) |
| `clientQuestions` | `object[]` | Prioritised follow-up questions (`id`, `priority`: `High` \| `Medium` \| `Low`, `question`, `rationale`) |
| `meta` | `object` | Metadata including `aiIntegrated`, `model`, and ISO `timestamp` |

**Error Responses:**

- `400 Bad Request` — Missing/empty `requestText`, exceeds `10,000` characters, or malformed JSON body
- `403 Forbidden` — Request origin blocked by `CORS_ORIGIN` policy
- `429 Too Many Requests` — Gemini API rate limit or quota exceeded
- `502 Bad Gateway` — Gemini authentication failure or malformed/incomplete AI output
- `503 Service Unavailable` — Missing `GEMINI_API_KEY`, unavailable model, or Gemini service unreachable
- `500 Internal Server Error` — Unexpected server error

---

## Deployment

- **Frontend (Vercel):** Deployed at https://brief-ready-sigma.vercel.app
  - Root directory: `frontend`
  - Environment variable: `VITE_API_BASE_URL=https://briefready-34iw.onrender.com`
- **Backend (Render):** Deployed at https://briefready-34iw.onrender.com
  - Root directory: `backend`
  - Environment variables: `GEMINI_API_KEY`, `GEMINI_MODEL`, `NODE_ENV=production`, and `CORS_ORIGIN=https://brief-ready-sigma.vercel.app`

---

## Team Members and Responsibilities

**Team Name:** Tech Novas

| Team Member | Role | Responsibilities |
| :--- | :--- | :--- |
| Singireddy Sahasra Reddy | Backend Developer | Backend API development, Gemini API integration, Zod validation, error handling and API security |
| Bhavya Gutta | Frontend Developer | React UI development, Tailwind CSS styling, results dashboard and interactive components |
| Raveena Ravula | AI Logic & Quality Testing | Prompt engineering, requirement classification, ambiguity detection and AI output testing |

---

## Screenshots

### Input & Analysis Workspace
![BriefReady Input and Analysis Workspace](docs/screenshots/input-workspace.png)

### Requirements Classification & Supporting Evidence
![Confirmed, Unclear, Missing Requirements and Supporting Phrases](docs/screenshots/requirements-evidence.jpg)

### Editable Project Brief & Deliverables Checklist
![Editable Project Brief and Deliverables Checklist with Proposed Badge](docs/screenshots/brief-and-deliverables.jpg)

### Prioritised Client Questions
![Prioritised Questions for the Client with Question Type and Priority Badges](docs/screenshots/client-questions.jpg)

---

## Future Enhancements

The following capabilities are planned for future iterations and are not yet implemented:

- **Improved AI Accuracy and Evidence Verification:** Stronger grounding checks and confidence scoring to further reduce ambiguity and verify every requirement classification against source text.
- **Exporting Briefs as PDF or DOCX:** One-click document export so teams can send formatted project briefs directly to clients.
- **Project-Specific Brief Templates:** Tailored analysis schemas and brief layouts for common project types such as marketing websites, SaaS MVPs, mobile apps, and e-commerce builds.

