# BhasaCare

BhasaCare helps patients share health concerns in their preferred language. It transcribes and translates their words, creates an AI-generated summary for a doctor, and lets the doctor send a translated report back.

## The problem

When patients and healthcare professionals do not share a language, important details can be difficult to communicate. BhasaCare supports clearer communication between them.

## How it works

1. A patient registers and selects a preferred language.
2. The patient enters their doctor's public ID (`BHC-D-#####`).
3. The patient records and submits an audio message.
4. BhasaCare transcribes the audio, translates it into English, and generates a structured summary.
5. The doctor reviews the material in their dashboard. Doctor accounts must be approved before they can use doctor features.
6. The doctor writes a report in English. BhasaCare translates it into the patient's preferred language.
7. The patient can view the report with their material.

## Key features

- Firebase email/password authentication for patients and doctors
- Unique patient and doctor public IDs
- Audio recording and patient material generation
- Speech-to-text transcription and language translation
- Structured AI-generated summaries
- Patient material history and doctor material management
- English doctor reports with translated versions

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router |
| Backend | Node.js, Express, Multer |
| Database and authentication | Cloud Firestore, Firebase Authentication, Firebase Admin |
| AI and external services | Groq Whisper, DeepL, Google Gemini |
| Deployment | Docker Compose, Nginx |

## Project architecture

```mermaid
flowchart LR
    P[Patient records audio] --> G[Groq transcribes]
    G --> D[DeepL translates to English]
    D --> AI[Gemini creates summary]
    AI --> FS[(Firestore material)]
    FS --> Doc[Approved doctor reviews]
    Doc --> R[Doctor writes English report]
    R --> T[DeepL translates report]
    T --> FS
    FS --> Patient[Patient views report]
```

## Run locally with Docker

### Prerequisites

- Git
- Docker Desktop with Docker Compose

### Start the application

From a terminal, clone the repository and start Docker Compose:

```sh
git clone https://github.com/abirsutradhar2007/Bhasacare.git
cd Bhasacare
docker compose up --build
```

Open the application at **http://localhost:8080**. The backend health endpoint is **http://localhost:8080/api/health**.

The public landing page and health endpoint do not require private API credentials. Login and protected features require Firebase configuration; transcription, translation, and summaries require their respective service keys. Stop the containers with:

```sh
docker compose down
```

## Environment variables

Local `.env` files are ignored by Git. The repository includes `backend/.env.example` and `frontend/.env.example` as templates; never commit real credentials.

For Docker, Compose reads frontend `VITE_*` values from a root `.env` file. For local frontend development, use `frontend/.env.local`. Backend settings belong in `backend/.env`, based on `backend/.env.example`.

| Variables | Purpose |
| --- | --- |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Public Firebase web-app configuration used by the frontend. Needed for authentication, not for the public landing page. |
| `VITE_API_BASE_URL` | Optional frontend API URL override. Docker normally uses the same-origin `/api` Nginx proxy. |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Private Firebase Admin credentials used by the backend for authenticated and Firestore operations. Configure all three together. |
| `GOOGLE_APPLICATION_CREDENTIALS` | Alternative Firebase Admin credential source when the credential file is available to the backend runtime. |
| `GROQ_API_KEY` | Audio transcription. |
| `DEEPL_API_KEY` | Transcript and report translation. |
| `GEMINI_API_KEY` | AI-generated summaries. |
| `GEMINI_MODEL` | Optional Gemini model; defaults to `gemini-2.5-flash`. |

Firebase web configuration is public client configuration; Firebase Admin credentials and AI service keys are private and must stay on the backend. Audio material generation requires Groq, DeepL, and Gemini. The features report missing configuration when a required service is not set.

## Project structure

```text
backend/       Express API, Firebase Admin, and AI integrations
frontend/      React application
docker-compose.yml
README.md
```

## API overview

Protected routes require a Firebase ID token. Patient routes require a patient account; doctor routes require an approved doctor account.

| Group | Method and path | Description |
| --- | --- | --- |
| Authentication | `POST /api/auth/profile` | Create the signed-in user's BhasaCare profile. |
| Authentication | `GET /api/auth/me` | Get the signed-in user's profile. |
| Patient | `POST /api/v1/patient/materials/generate` | Generate a material from submitted audio. |
| Patient | `POST /api/v1/patient/getTranscript` | Transcribe and translate submitted audio. |
| Patient | `POST /api/v1/patient/getTranslate` | Transcribe and translate submitted audio. |
| Patient | `GET /api/v1/patient/materials` | List the patient's materials. |
| Patient | `GET /api/v1/patient/materials/:materialId` | Get a patient's material. |
| Patient | `GET /api/v1/patient/materials/:materialId/report` | Get the report for a patient's material. |
| Doctor | `GET /api/v1/doctor/materials` | List materials assigned to the doctor. |
| Doctor | `GET /api/v1/doctor/materials/:materialId` | Get an assigned material. |
| Doctor | `POST /api/v1/doctor/materials/:materialId/report` | Submit an English report for translation and saving. |
| System | `GET /api/v1/system/status` | Check whether backend services are configured. |
| System | `GET /api/health` | Check that the backend is running. |

Email/password sign-in and registration use the Firebase Authentication client SDK.

## Important notes

- BhasaCare is a communication and documentation aid, not a medical diagnosis system.
- AI-generated summaries do not replace professional medical judgment and are not guaranteed to be medically accurate.
