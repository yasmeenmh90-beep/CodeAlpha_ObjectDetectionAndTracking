# VisionTrack AI · Ultimate Edition

**Local-first visual intelligence workstation | CodeAlpha AI Internship · Task 04**

[![CI](https://github.com/yasmeenmh90-beep/CodeAlpha_ObjectDetectionAndTracking/actions/workflows/ci.yml/badge.svg)](https://github.com/yasmeenmh90-beep/CodeAlpha_ObjectDetectionAndTracking/actions)
![Python](https://img.shields.io/badge/Python-3.12-e2bd77?style=flat-square)
![React](https://img.shields.io/badge/React-19-42d8ef?style=flat-square)
![YOLO](https://img.shields.io/badge/YOLO-11-b39aff?style=flat-square)

Object detection, sampled video tracking, spatial analytics and local reporting in a premium customizable workstation.

## Workspaces

| Workspace | Capability |
|---|---|
| Overview | Mission control, stored activity and host telemetry |
| Live Studio | Browser camera inference |
| Video Intelligence | Local video inference, playback and annotated export |
| Tracking Lab | ByteTrack / Deep SORT, IDs, trajectories and inspector |
| Zone Intelligence | Polygon zones, crossing counts, dwell and heatmaps |
| Analytics | Date/class filters, confidence and session reports |
| Model Playground | YOLO11 n/s/m benchmark, CPU/CUDA/MPS |
| System Monitor | CPU, memory and host details |
| Detection History | SQLite event ledger and export |
| Multi-Camera | Up to four sources and local smart alerts |
| Settings | Six themes, preferences and JSON configuration |

## Architecture

```mermaid
flowchart LR
 A[Camera or video] --> B[React sampled frames]
 B --> C[FastAPI]
 C --> D[YOLO11 inference]
 D --> E[ByteTrack or Deep SORT]
 D --> F[SQLite events]
 E --> F
 E --> G[SVG overlays and zone analytics]
 F --> H[Reports and mission control]
 G --> I[Canvas snapshot and recording]
 C --> J[Model benchmark]
```

## Run locally (no Docker)

Requirements: Python 3.12, Node.js 22, supported browser and internet for initial model weights.

```bash
git clone https://github.com/yasmeenmh90-beep/CodeAlpha_ObjectDetectionAndTracking.git
cd CodeAlpha_ObjectDetectionAndTracking/backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-vision.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8004
```

In a second terminal from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open http://127.0.0.1:5174. API documentation: http://127.0.0.1:8004/docs.

## Verification

```bash
# backend (activated environment)
python -m pytest -q
python -m ruff check app tests
# frontend
npm test
npm run build
```

CI checks API contracts, mocked inference, analytics, geometry, preferences and TypeScript production build. Real model inference, physical cameras, recording, browser appearance and performance require local acceptance testing.

## Showcase and submission

- [Final audit and acceptance checklist](docs/FINAL-AUDIT.md)
- [Actual screenshot capture workflow](docs/SCREENSHOTS.md)
- [Five-minute demo script](docs/DEMO.md)
- [API documentation](docs/API.md)

## Limitations

Local-only, unauthenticated application. Do not expose it publicly. Sampled observations are not unique object counts; pixel speed is not physical speed. Tracking sessions share serialized inference. PDF export uses browser print; recording depends on browser codec support. Historical confidence/session metadata is available only for newer events. Settings, zones and alerts are browser-local. No deployment or fabricated benchmark/screenshot evidence.

## Internship

CodeAlpha · Artificial Intelligence · Object Detection and Tracking.
