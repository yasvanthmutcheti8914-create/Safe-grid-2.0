# SafeGrid AI — AI-Assisted Public Safety Monitoring & Behaviour Detection

> **MANDATORY SYSTEM PRINCIPLE:**  
> **"AI flags possible incidents. People verify evidence. Authorized responders decide what happens next."**  
> *Every AI detection is an uncertain observation requiring human review. No facial recognition, emotion scoring, or automated emergency dispatch.*

---

## 1. Core Product Overview

**SafeGrid AI** is an MVP control-room platform designed for public transit concourses, municipal corridors, and pedestrian facilities. A safety operator uploads CCTV surveillance footage, and the backend performs multimodal visual analysis using **Google Gemini** (via the official Google GenAI SDK). 

The platform flags time-stamped moments of possible harassment or unsafe behaviour, cuts synchronized evidence clips and thumbnails using **FFmpeg** and **OpenCV**, and visualizes them on an interactive control-room dashboard and event timeline. A human reviewer verifies the visual evidence before any downstream simulated alert can be approved.

---

## 2. Strict Observational Guardrails

### Allowed Event Categories (Observable Physical Actions Only):
- **`UNWANTED_PHYSICAL_CONTACT`**: One person touching, grabbing, or restraining another who appears to resist, recoil, or move away.
- **`BLOCKING_OR_FOLLOWING`**: Persistent physical obstruction or following of a person attempting to leave.
- **`PHYSICAL_ALTERCATION`**: Pushing, striking, or an active physical struggle.
- **`VISIBLE_DISTRESS_RESPONSE`**: Recoiling, pushing someone away, running, or calling for help.
- **`NO_EVENT_DETECTED`**: Returned when no clear observable physical event occurs.

### Prohibited Inferences:
- 🚫 **No facial recognition** or identification of individuals.
- 🚫 **No judging "bad behaviour" from facial expressions alone**. (Facial expressions may only be mentioned as weak secondary context).
- 🚫 **No inferences** based on gender stereotypes, clothing, appearance, social background, caste, religion, or criminal intent.
- 🚫 **Gemini never determines guilt**, never commands hardware actuators, and never makes emergency-response decisions.

---

## 3. Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS (Deep Forest Green `#0B1712` & Mint `#34D399`), Leaflet (OpenStreetMap GIS).
- **Backend**: Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0 (PostgreSQL-ready schema, default SQLite for portable zero-config execution).
- **AI Engine**: Google Gemini API via official `google-genai` Python SDK (`GEMINI_MODEL`, default `gemini-2.5-flash`), with dependency-injected mock engine for deterministic offline demo & test execution.
- **Media Processing**: FFmpeg 9.0 (faststart MP4 normalization & evidence clip extraction) and OpenCV (keyframes & Haar cascade face blur privacy filter).
- **Real-Time Telemetry**: FastAPI WebSockets (`/ws`) for live incident delivery and simulated alarms.

---

## 4. Localhost URLs & Access

When started locally, access the services at:

| Component | URL | Description |
| :--- | :--- | :--- |
| **Control Room Frontend** | [http://localhost:5173](http://localhost:5173) | React dashboard, timeline player, queue & GIS map |
| **Direct Code Download (.zip)** | [http://localhost:5173/safegrid-ai.zip](http://localhost:5173/safegrid-ai.zip) | Instant one-click download of full project source archive |
| **Backend REST API** | [http://localhost:8000](http://localhost:8000) | FastAPI core microservice |
| **Interactive API Documentation** | [http://localhost:8000/docs](http://localhost:8000/docs) | Swagger UI for all REST endpoints |
| **System Diagnostics & Health** | [http://localhost:8000/api/health](http://localhost:8000/api/health) | Live DB, storage, and Gemini status |
| **Download Source Endpoint** | [http://localhost:8000/api/download-source](http://localhost:8000/api/download-source) | API endpoint packaging and streaming source ZIP |

---

## 5. Pre-Configured Demo Credentials

| Role | Username | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Operator** | `operator` | `operator123` | Review incidents, verify, dismiss, approve simulated alarms |
| **Admin** | `admin` | `admin123` | System settings, video/evidence purging, user management |
| **Viewer** | `viewer` | `viewer123` | Read-only inspection of dashboard, queue, and GIS map |

*(A one-click role selector is also available on the Login screen and Topbar for immediate evaluation).*

---

## 6. Hackathon Demonstration Script

Follow this sequence to demo the full platform:

1. **Log In as Operator**:
   - Navigate to [http://localhost:5173/login](http://localhost:5173/login) and sign in as `operator` / `operator123`.
2. **Review Persistent Ethical Disclaimers**:
   - Note the top persistent notice: *"AI flags possible incidents. People verify evidence. Authorized responders decide what happens next."*
3. **Upload Surveillance Footage**:
   - Navigate to **Upload & Analyse** (`/upload`).
   - Select a sample CCTV clip (`.mp4`, `.mov`, `.webm`), choose a camera station (e.g. `CAM-01 - Concourse Gate 4`), and toggle **Privacy Face Blurring**.
   - Click **Upload & Start AI Analysis**.
   - Observe live multi-stage progress: `Uploaded (30%)` &rarr; `FFmpeg Normalizing (65%)` &rarr; `Gemini Inspecting (85%)` &rarr; `Complete (100%)`.
4. **Interactive Timeline Playback**:
   - Click **Open Video Review & Timeline** (`/review`).
   - The video player loads with a synchronized timeline below.
   - Click highlighted incident timestamp blocks to jump playback directly to the moment of flagged physical contact or obstruction.
   - Inspect the AI's objective physical description, confidence score, and explicit uncertainty notes.
5. **Human Review & Simulated Alarm Rule**:
   - Open **Incident Details** (`/incidents/{id}`).
   - Click **Approve Simulated Alarm** while the incident is in `PENDING_REVIEW` &rarr; Notice it is **strictly rejected** by backend safety rules.
   - Click **Mark as Verified Incident** &rarr; Status updates to `VERIFIED` and logs an immutable audit entry.
   - Now click **Approve Simulated Alarm** &rarr; Broadcasts an auditory beep and an emergency banner across all connected control-room screens via WebSockets.
   - Notice the prominent label: *"SIMULATED, no real alarm or emergency service is connected."*
6. **GIS Map & Printable Incident Report**:
   - Open **Camera Stations Map** (`/map`) to view registered camera stations with Leaflet tiles.
   - Click **Export Incident Report** on the incident detail page to generate a printable PDF-ready summary with disclaimers.
   - Open **Audit Logs** (`/audit-logs`) to verify the complete tamper-evident audit record.
7. **State Limitations Aloud**:
   - Remind stakeholders: *"This demonstration operates on uploaded sample clips. It is not an evaluated accuracy benchmark, and no physical alarm or emergency dispatch is connected."*

---

## 7. How to Start the App Locally

### Prerequisites
- Python 3.12+
- Node.js 18+ and npm
- FFmpeg on system PATH

### Installation & Execution

1. **Backend Server**:
   ```powershell
   # Activate Python environment
   .\.venv\Scripts\activate
   
   # Run automated test suite (16 tests)
   pytest -v
   
   # Start FastAPI backend (port 8000)
   uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
   ```

2. **Frontend Client**:
   ```powershell
   # In a separate terminal
   npm install
   npm run dev:client
   ```

3. **Or Run Both Simultaneously**:
   ```powershell
   npm run dev
   ```

---

## 8. Automated Test Pass Summary

16 backend unit tests run across all core safety and workflow requirements:
- Schema validation of Gemini JSON, including rejection of malformed outputs and prohibited categories.
- Upload validation (file format, size limits, and path traversal protection).
- Incident deduplication (temporal window merging).
- Human review status transitions (`PENDING_REVIEW` &rarr; `VERIFIED` &rarr; `DISMISSED` &rarr; `ESCALATED`).
- Simulated alarm safety check: **rejected unless incident is VERIFIED**.
- Audit logging for every operator and system action.
- Clear structural distinction of `DEMO TEST EVENT` from real AI analyses.
- WebSocket live notification delivery.
