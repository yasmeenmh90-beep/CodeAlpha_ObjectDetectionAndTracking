<div align="center">

# VISIONTRACK AI

**Local-first computer vision workstation**

CodeAlpha AI Internship · Task 04 · Object Detection & Tracking

![Python](https://img.shields.io/badge/Python-3.12-D4AF67?style=flat-square&logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-171717?style=flat-square&logo=fastapi)
![React](https://img.shields.io/badge/React-19-D4AF67?style=flat-square&logo=react)
![YOLO](https://img.shields.io/badge/YOLO11-Vision-171717?style=flat-square)
![SQLite](https://img.shields.io/badge/SQLite-Analytics-D4AF67?style=flat-square&logo=sqlite)
[![CI](https://github.com/yasmeenmh90-beep/CodeAlpha_ObjectDetectionAndTracking/actions/workflows/ci.yml/badge.svg)](https://github.com/yasmeenmh90-beep/CodeAlpha_ObjectDetectionAndTracking/actions/workflows/ci.yml)

</div>

## Overview

VisionTrack AI combines pretrained YOLO11 object detection, browser webcam and local video input, ByteTrack and Deep SORT tracking, region-of-interest analytics and persistent inference history in a dark-and-gold React workstation.

All nine planned source/documentation phases are published. Automated checks passed at the Phase 8 commit. Live model, webcam and browser acceptance testing remains required before submission.

## Workspace

| Module | Function |
| --- | --- |
| Overview | Launch shortcuts and live host metrics |
| Live Studio | Sampled webcam detection |
| Video Intelligence | Sampled local video detection |
| Tracking Lab | Session-scoped IDs and trajectories |
| Zone Intelligence | Rectangular ROI, directional line counts and heatmap |
| Analytics | Class distribution, frame counts and inference latency |
| Model Playground | Image upload, confidence, boxes and annotated image export |
| System Monitor | CPU, RAM and host information |
| Detection History | SQLite events, CSV export and deletion |
| Settings | Local motion, density and confidence preferences |

## Architecture

```mermaid
flowchart LR
  A[Webcam / video / image] --> B[React TypeScript UI]
  B --> C[Vite local API proxy]
  C --> D[FastAPI]
  D --> E[YOLO11 + OpenCV]
  E --> F[ByteTrack / Deep SORT]
  E --> G[Annotated image and detections]
  F --> G
  G --> B
  B --> H[ROI and heatmap counters]
  D --> I[(SQLite inference history)]
  I --> D
  D --> J[Host metrics]
```

## Quick start — macOS, no Docker

Requirements: Git, Python 3.12 recommended, Node.js 22. Internet access is needed for dependency installation and first model download.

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

If already cloned, use `git pull origin main` instead of cloning again.

Second terminal:

```bash
cd ~/Documents/CodeAlphaInternship/Task4/CodeAlpha_ObjectDetectionAndTracking/frontend
npm install
npm run dev
```

- [Workspace](http://127.0.0.1:5174)
- [OpenAPI documentation](http://127.0.0.1:8004/docs)
- [Health endpoint](http://127.0.0.1:8004/api/health)

## Usage

1. Model Playground: choose JPEG, PNG or WebP (10 MB / 20 MP maximum), adjust confidence and detect.
2. Live Studio: enable webcam, grant permission, start and stop detection; release camera when finished.
3. Video Intelligence: select a browser-supported video and start processing.
4. Tracking Lab: select ByteTrack or Deep SORT, then start a webcam or video session.
5. Zone Intelligence: configure ROI and horizontal counting line before starting; inspect counters and heatmap.
6. Analytics and Detection History: inspect recorded observations and export recent CSV rows.

## Testing

Backend (from backend directory with virtual environment active):

```bash
python -m pytest -v
python -m ruff check app tests
```

Frontend (from frontend directory):

```bash
npm test
npm run check
npm run build
npm audit
```

See [acceptance checklist](docs/ACCEPTANCE.md) for actual model and browser verification. CI uses lightweight tests without downloading vision models.

## Documentation

- [API reference](docs/API.md)
- [Demo video script](docs/DEMO.md)
- [Screenshot capture guide](docs/SCREENSHOTS.md)
- [Acceptance and submission checklist](docs/ACCEPTANCE.md)

## Privacy and limitations

Local loopback use only; no authentication or public deployment hardening. No raw images, video recordings or tracking identities are stored in SQLite. The latest 10,000 inference events are retained; history exports the latest 100. Counts represent observations rather than unique people. ROI counters are browser-local. Tracking IDs may change after occlusion or restart. Video processing samples frames, not every source frame. Actual throughput depends on hardware and model. No annotated video export. Review upstream Ultralytics and other dependency licenses before redistribution.

## Acknowledgments

Developed for CodeAlpha's AI internship, Task 4. Uses OpenCV, Ultralytics YOLO, ByteTrack, Deep SORT, FastAPI, React and SQLite.

## Phase 10: Cinematic tracking

Video studios request clean inference frames and render synchronized SVG annotations using actual bounding boxes, confidence and session IDs. Tracking trails use up to 60 observed bottom-center points. Toggle boxes, labels, IDs, confidence, trails, glow and frame analytics; traffic/pedestrian filters affect display only. The source preview remains available. No synthetic detections or predicted paths are drawn. Actual tracker and browser testing remains required.

## Phase 11 — Ultimate workstation

Grouped navigation, searchable workspace palette (Cmd/Ctrl+K), page-specific accents, compact glass panels, overview shortcuts, live system gauges and redesigned controls across all ten workspaces. Existing API and inference behavior remain unchanged. Visual acceptance on a running browser remains manual.

## Phase 12 — AI Mission Control

Overview now polls real retained analytics every five seconds, with manual refresh, event-sequence chart filters, object distribution, recent activity, system health and workspace shortcuts. Runtime counters and retained history are explicitly distinguished. No simulated FPS, active-track counts or detections are shown. Radar is decorative. Analytics failures retain the last snapshot with a warning. Browser acceptance remains manual.

## Phase 13 — Cinematic Video Studio Pro

Video workspaces now include annotated PNG snapshots, browser MediaRecorder export (WebM or MP4 depending on support), 100–300% display zoom, fullscreen, searchable collapsible object inspector, and file playback pause/resume, speed and stopped-only seeking. Exports composite the actual inference frame and SVG annotations, not HUD or display zoom. Recording is silent sampled-frame output, capped at two minutes or approximately 100 MB; browser support and visual output require manual testing. No server-side recording or deployment.

## Phase 14 — Advanced object tracking

Select a track in the viewport or inspector, filter by class or ID, inspect fading trajectories, observed duration, image direction, pixel speed and up to 60 journey samples. Motion uses server monotonic observation time and bottom-center image coordinates; it is not calibrated physical speed or original video time. History resets on disappearance and new sessions. Browser and actual tracker acceptance remain manual.

## Phase 15 — Zone Intelligence Pro

Stop after an inference frame, draw up to eight polygons (3–20 vertices) or a finite two-point counting line on the viewport, save configuration locally, then restart. Zone statistics use real backend track IDs and bottom-center coordinates. Restricted alerts are local observations, not security guarantees. Dwell sums current observed occupancy time; missing tracks are not exits. Heatmap is 20×20 sampled positions. Configuration is browser-local; no server-side zone persistence. Existing backend tracking API is unchanged.

## Phase 16 — Analytics and reports

Analytics reads up to 10,000 retained events with UTC date/class filters, daily area trends, latency lines, confidence bars, class donut and tracking-session comparison. New metadata is stored in a separate SQLite table; older events remain readable without invented confidence or session values. Export CSV/JSON or preview and use browser Print / Save PDF. Refresh is manual. No images are stored.

## Phase 17 — Multi-Camera and Smart Alerts

Multi-Camera supports up to four independent tracking sources, local videos or browser camera devices, per-source metrics, count and saved restricted-polygon rules, and a local notification history (200 events). Alerts trigger on condition transitions, not every frame. Shared backend inference is serialized; actual throughput and camera compatibility require local testing. Source labels are held in tracking sessions; alert history is browser-local.

## Phase 18 — AI Model & Performance Lab

Model Playground supports YOLO11 nano/small/medium, available CPU/CUDA/MPS devices, confidence, IoU, resolution and 1–10 measured predictions after one warm-up. Compare up to 12 runs on the same image and export CSV/JSON. Timings are synchronized prediction wall time, excluding model loading and JPEG encoding; throughput is reciprocal mean latency, not video FPS or accuracy. Experiments use a separate model under the shared inference lock and do not change tracking defaults. First run may download weights. Hardware testing is required locally.

## Phase 19 — Settings & Theme Studio

Six live themes (Royal Gold default), custom accent, system/monospace typography, text scaling, density, motion and keyboard shortcut preferences. Settings persist in browser local storage; versioned JSON import/export validates supported fields and resets invalid values. Ctrl/Cmd+K opens the palette, Alt+, opens Settings, Escape closes the palette. Confidence applies to newly opened studios. Shared workspace surfaces are themed; semantic tracking colors, alert severity and some visualization palettes remain distinct.
