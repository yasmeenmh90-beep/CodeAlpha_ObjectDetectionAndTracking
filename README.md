# VisionTrack AI

**CodeAlpha AI Internship — Task 4: Object Detection and Tracking**

Premium, local-first computer vision studio. Phase 1 establishes a FastAPI backend, dark/gold React dashboard, live host metrics, tests and automated CI.

> **Status: Phases 1–7 implemented in source; runtime testing remains pending.**

## Run locally (MacBook, without Docker)

Requires Python 3.11/3.12, Node.js 22+, and Git.

```bash
mkdir -p ~/Documents/CodeAlphaInternship/Task4
cd ~/Documents/CodeAlphaInternship/Task4
git clone https://github.com/yasmeenmh90-beep/CodeAlpha_ObjectDetectionAndTracking.git
cd CodeAlpha_ObjectDetectionAndTracking/backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-vision.txt
cp .env.example .env
python -m uvicorn app.main:app --host 127.0.0.1 --port 8004 --reload
```

In a second terminal:

```bash
cd ~/Documents/CodeAlphaInternship/Task4/CodeAlpha_ObjectDetectionAndTracking/frontend
npm install
npm run dev
```

- Dashboard: http://127.0.0.1:5174
- API documentation: http://127.0.0.1:8004/docs
- API health: http://127.0.0.1:8004/api/health

## Tests

```bash
cd backend
source .venv/bin/activate
python -m pytest -q
ruff check app tests
cd ../frontend
npm run build
```

## Architecture

```text
React + TypeScript UI (:5174) ── /api proxy ── FastAPI (:8004)
                                                ├─ /api/health
                                                ├─ /api/dashboard
                                                ├─ /api/system
                                                └─ /api/models
```

## Nine-phase roadmap

1. Foundation — API, React dashboard, live hardware metrics, tests, CI
2. YOLO model setup and image inference
3. Webcam and uploaded video real-time pipeline
4. ByteTrack / Deep SORT, persistent IDs and trajectories
5. Zones, counting and line-crossing
6. Frontend integration, camera controls and user flows
7. Analytics, session history and exports
8. Robustness, performance and end-to-end tests
9. Final documentation, screenshots and demo video

The application binds only to localhost by default. Do not commit credentials, private video files, model weights or generated recordings. Review upstream licensing before redistributing Ultralytics models.

## Phase 2: Image detection

Open Model Playground, choose a JPEG/PNG/WebP image (up to 10 MB and 20 MP), adjust confidence and click Detect objects. Results include annotated image, classes, confidence, bounding boxes and inference latency. The first request downloads YOLO11 Nano weights. CPU, MPS and CUDA are selected automatically. CI tests validate the API contract without downloading model weights; actual inference needs a local smoke test. Counters reset on server restart.

## Phase 3: Live video

Open Live Studio, enable the camera and grant browser permission, then start detection. For Video Intelligence choose a browser-supported local video and start detection. Frames are captured in the browser and sent sequentially to the local YOLO API. Output is sampled, not frame-complete; processing FPS measures request throughput, not source FPS. Stop pauses processing; Release camera turns off the camera. No video recordings are stored. Tracking IDs and annotated video export are not yet implemented.

## Phase 4: Tracking Lab

Install requirements-vision.txt again. Open Tracking Lab, choose webcam or local video, select ByteTrack or Deep SORT and start detection. IDs and short trajectories are scoped to each session; IDs can change after occlusion or restart. Sessions expire after 10 minutes of inactivity. Tracking runs on sampled frames, not every source frame. Deep SORT uses CPU embeddings. Actual tracker integration requires local testing; CI tests session lifecycle without downloading models.

## Phase 5: Zone Intelligence

Select webcam or video, choose a tracker, adjust the rectangular ROI and horizontal line, then start detection. Counts use consecutive observed track centers: entry/exit requires a visible transition across the ROI boundary; line counts are directional and use a 1.5% deadband. Missing tracks are not treated as exits. The 12×12 heatmap accumulates sampled observations. Counts reset on start, remain in browser memory and are not unique-person counts. No persistent analytics yet.

## Phase 7 analytics

SQLite stores the latest 10,000 inference events locally in backend/analytics.db, including timestamp, mode, class counts and latency. Analytics refreshes every five seconds. Detection History shows the latest 100 events and exports those rows as CSV. Clear history deletes stored events. No images or tracking identities are stored. Counts are frame observations, not unique objects or session totals. Zone statistics remain browser-local.

## Phase 6 workspace

Overview launch shortcuts, fullscreen video panels, and local motion, density and default confidence preferences. Confidence applies when opening a new studio. OS reduced motion is respected.

## Phase 8 regression checks

Run `python -m pytest -q` and `ruff check app tests` from backend. Run `npm test` (Node 22) and `npm run build` from frontend. Tests cover ROI transitions, crossing deadband, duplicate IDs, session limits and expiry, and nonfatal analytics storage errors. Live model and browser smoke tests remain manual. Stopping a studio aborts the browser request; already-running server inference may finish. The application is intended for loopback use, not public deployment.
