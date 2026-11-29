# BhasaCare Frontend

Phase 1 provides the public landing page, Firebase email/password authentication,
patient and doctor registration, protected role-based workspaces, profile access,
and sign out. Phase 2 adds the patient dashboard, audio material generation,
patient material history and details, and translated doctor reports. Phase 3 adds
the doctor dashboard, assigned material list and details, and report submission.

## Requirements

- Node.js and npm
- The BhasaCare backend running locally or at the URL configured below
- A Firebase project with Email/Password sign-in enabled
- Firebase Web App configuration values

Install dependencies from this folder:

```sh
npm install
```

Create `.env.local` from `.env.example`, then enter the Firebase Web App
configuration values. `VITE_API_BASE_URL` should point to the backend origin,
such as `http://localhost:5000`.

```dotenv
VITE_API_BASE_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Only public Firebase web configuration belongs in these frontend variables.
Never put Firebase Admin credentials or other server secrets in a `VITE_`
variable.

Start the frontend from this folder:

```sh
npm run dev
```

Available checks:

```sh
npm run lint
npm run build
```

## Backend integration

The frontend uses the implemented authentication endpoints only:

- `POST /api/auth/profile` with `{ name, role, preferredLanguage }`
- `GET /api/auth/me` with a Firebase ID token in `Authorization: Bearer <token>`

The server gets the UID from the token. The frontend does not send a UID or an
approval value. The backend currently supports only `name`, `role`, and
`preferredLanguage` for profile creation; it does not accept professional
registration details. Doctor registration uses the supported profile shape and
the backend creates the doctor profile as `approved: false`, so the workspace
shows a verification-pending state until approval.

The backend assigns each profile a stable public ID (`BHC-P-#####` for patients
and `BHC-D-#####` for doctors). It is shown after registration and on the
dashboard/profile page; use the profile's **Copy ID** button to share it.
Patients enter the doctor's public ID when generating material. Firebase UIDs
remain internal and are never substituted for public IDs in the interface.

Patient material features use:

- `POST /api/v1/patient/materials/generate` as multipart form data containing
  `audio`, `doctorId` (a `BHC-D-#####` Doctor Public ID), and
  `originalLanguage`
- `GET /api/v1/patient/materials`
- `GET /api/v1/patient/materials/:materialId`
- `GET /api/v1/patient/materials/:materialId/report`

The audio recorder sends an accepted browser recording format (`webm`, `mp4`, or
`ogg`) and enforces the backend’s 15 MB limit before submission.

Doctor features use:

- `GET /api/v1/doctor/materials`
- `GET /api/v1/doctor/materials/:materialId`
- `POST /api/v1/doctor/materials/:materialId/report` with
  `{ englishReport }`

Doctor API requests use the Firebase ID token. The backend obtains the doctor UID
from that token, enforces ownership, and requires the doctor profile to be
approved. The list response includes each material's public IDs and report
status. The detail response also includes the patient's preferred language,
saved report (or `null`), and original language.

## Manual patient-to-doctor-to-patient journey

1. Start the backend and frontend, then open the frontend in a supported browser.
2. Register as a patient with a name, email, password, and preferred language.
3. Sign in and verify the dashboard shows the live material total and an empty
   state when there are no materials.
4. Open the patient profile and copy the Patient ID. Choose **Create a new
   material**, choose the language you will speak, enter the doctor's
   `BHC-D-#####` public ID, allow microphone access, record, stop, and preview.
5. Submit the recording. Wait for the backend processing state, then verify the
   generated material opens with its transcript and summary.
6. Open **All materials**, select a saved material, expand both transcript
   sections, and review its summary.
7. Register a doctor account and have an administrator approve its Firestore
   user profile (`approved: true`). The backend rejects doctor API calls until
   approval is granted.
8. Sign in as the approved doctor. Verify the dashboard count and assigned
   materials list; open a material and review the original transcript, English
   transcript, AI summary, and report status.
9. Write and preview an English report, submit it once, and verify that the
   translated report and submitted date appear on the material details page.
10. Sign back in as the patient who owns that material. Open its details and
    verify that the translated and original English reports are visible.
11. Test a doctor account that is not approved, a material ID belonging to a
    different doctor, invalid or empty report input, network failure, and an
    expired or signed-out session. The backend remains the authority for access
    control; the frontend does not send a doctor ID.

## Existing Firestore data migration

After deploying the backend changes, run the idempotent migration from the
`backend` directory with its Firebase Admin credentials configured in the
backend environment:

```powershell
node .\scripts\migrate-public-ids.js
```

It assigns IDs only where a user is missing one, reserves IDs to prevent
collisions, and backfills material public-ID fields without changing
`patientId` or `doctorId`. If it reports materials needing manual review, check
for missing linked profiles or conflicting existing public IDs before retrying.

## Folder structure

```text
src/
  components/       Shared brand, layout, form, and route-guard components
  config/           Firebase client configuration
  context/          Authentication provider and hook
  hooks/             Authenticated API and patient/doctor materials data hooks
  pages/             Landing, auth, patient and doctor materials, dashboards
  services/         Native Fetch API utility
  utils/            Shared navigation helpers
  App.jsx           Client-side route configuration
  index.css         Tailwind import and BhasaCare design system
  main.jsx          Vite entry point
```
