# VisionTrack AI · Ultimate Edition

**Real-time object detection, tracking and spatial analytics | CodeAlpha AI Internship · Task 04**

[![CI](https://github.com/yasmeenmh90-beep/CodeAlpha_ObjectDetectionAndTracking/actions/workflows/ci.yml/badge.svg)](https://github.com/yasmeenmh90-beep/CodeAlpha_ObjectDetectionAndTracking/actions)
![Python](https://img.shields.io/badge/Python-3.12-e2bd77?style=flat-square)
![FastAPI](https://img.shields.io/badge/FastAPI-backend-63d9a6?style=flat-square)
![React](https://img.shields.io/badge/React-19-42d8ef?style=flat-square)
![YOLO](https://img.shields.io/badge/YOLO-11%20%7C%20YOLOE-b39aff?style=flat-square)
![Tests](https://img.shields.io/badge/tests-56%20passing-fa8d9e?style=flat-square)

VisionTrack AI is a local computer vision workstation. It detects objects from a webcam or video file, tracks them across frames, counts them in zones and turns every session into analytics. It ships with **its own custom-trained YOLO11 model** for personal objects, which runs alongside the standard 80-class model.

<p align="center">
  <img src="docs/media/webcam-my-objects.gif" alt="Live webcam detection of personal objects with the custom-trained model" width="85%">
</p>

## Highlights

- 🎯 **Live detection** from the browser webcam or a video file, with boxes, labels, confidence, FPS and latency on every frame
- 🧠 **Custom-trained model** for 8 personal objects (AirPods, Apple Watch, sunglasses, perfume, water bottle, flower, pen, book), fused with YOLO11's 80 COCO classes
- 🔍 **Open-vocabulary detection** with YOLOE: type any object name, or use the prompt-free model with about 4,585 classes
- 🧭 **Multi-object tracking** with ByteTrack or Deep SORT: persistent IDs, trajectories and a live track roster
- 📍 **Zone Intelligence**: polygon zones, counting lines, entries and exits, dwell time, occupancy history, heatmaps and restricted-area alerts
- 📊 **Analytics**: class and time filters, detection heatmap, latency buckets, confidence charts, session reports and CSV/JSON export
- 📹 **Multi-Camera** wall with up to four sources and a combined alert feed
- ⚡ **Performance Lab**: YOLO11 n/s/m benchmarks on CPU, CUDA and Apple MPS with live CPU, memory and accelerator telemetry
- 🚀 Automatic GPU selection (CUDA → Apple MPS → CPU) and model warm-up at startup, so the camera starts instantly

## Demo

| Live webcam: custom-trained objects | Video file detection |
|---|---|
| ![iPhone detected on the webcam](docs/media/webcam-iphone.jpg) | ![Street video with detected vehicles and people](docs/media/video-detection.jpg) |
| ![Perfume detected by the custom model](docs/media/webcam-perfume.jpg) | ![Flower detected by the custom model](docs/media/webcam-flower.jpg) |

**Tracking Lab**: persistent IDs and a live roster in a busy scene

<p align="center"><img src="docs/media/tracking-lab.gif" alt="Tracking Lab with ByteTrack IDs" width="85%"></p>

**Zone Intelligence**: zones, counting and occupancy on a crowded crossing

<p align="center"><img src="docs/media/zone-intelligence.gif" alt="Zone Intelligence counting people and vehicles" width="85%"></p>

| Zone analytics | Multi-Camera wall |
|---|---|
| ![Zone occupancy and alerts](docs/media/zone-analytics.jpg) | ![Two tracked sources side by side](docs/media/multi-camera.jpg) |
| **Analytics** | **Overview** |
| ![Intelligence Analytics dashboard](docs/media/analytics.jpg) | ![Overview with detection totals and host telemetry](docs/media/overview-live.jpg) |

## Workspaces

| Workspace | Capability |
|---|---|
| Overview | Mission control: detection totals, class breakdown, latest frame, live feed and host telemetry |
| Detection Studio | Webcam and video file detection in one place: drag-and-drop upload, playback, detection timeline, snapshots and annotated export |
| Tracking Lab | ByteTrack / Deep SORT, persistent IDs, trajectories, track roster and inspector |
| Zone Intelligence | Polygon zones, counting lines, entries and exits, dwell, occupancy history, heatmaps and alerts |
| Analytics | Date, class and pipeline filters, heatmap, latency and confidence charts, session reports and CSV/JSON export |
| Performance Lab | YOLO11 n/s/m benchmarks on CPU/CUDA/MPS, speed comparison table and live CPU, memory and accelerator telemetry |
| Detection History | SQLite event ledger with search and export |
| Multi-Camera | Up to four sources, per-channel tracking and a smart alert feed |
| Settings | Six themes, accent colours, density, presets, keyboard shortcuts, and backup and restore |

## Detection models

Choose the model in **Detection Studio → Model**.

| Mode | What it detects | Best for |
|---|---|---|
| **Standard** | YOLO11, 80 COCO classes (people, vehicles, phones, laptops, books, cups…) | Fastest, everyday scenes |
| **Standard + My objects** | YOLO11 plus the custom-trained model for personal objects | Your own items on the webcam |
| **Everyday objects** | YOLOE prompt-free, about 4,585 classes | Wide vocabulary with no typing |
| **Custom** | YOLOE with the object names you type | Any object, no retraining |
| Open Images V7 | `MODEL_NAME=yolov8s-oiv7.pt` in `backend/.env`, 601 classes | Bigger fixed vocabulary |

## Custom-trained model

`backend/models/my_objects.pt` is a YOLO11n model trained end to end in this project:

1. **Data collection**: a recorded video of 8 personal objects, sampled at 3 frames per second, plus a reference photo of each object
2. **Labelling**: boxes proposed automatically with YOLOE visual prompts, then reviewed and corrected by hand (171 labelled images)
3. **Training**: YOLO11n fine-tuned for 40 epochs at 640 px with rotation, scale and brightness augmentation
4. **Result**: **0.92 mAP50 / 0.79 mAP50-95** on held-out frames, with recall of 0.99 or higher on every class
5. **Fusion**: a merge layer runs both models on each frame. Where they box the same object, the trained label replaces COCO look-alikes (for example "toothbrush" becomes "pen"), while COCO keeps the classes it knows best, such as people, phones and books

Per-class metrics and retraining steps are in [backend/training/README.md](backend/training/README.md). To retrain on new objects:

```bash
cd backend
python training/train_my_objects.py path/to/dataset/data.yaml --epochs 40
```

## Architecture

```mermaid
flowchart LR
 A[Webcam or video] --> B[React sampled frames]
 B --> C[FastAPI]
 C --> D[YOLO11 standard model]
 C --> K[Custom-trained model]
 C --> L[YOLOE open vocabulary]
 D --> M[Merge layer and label aliases]
 K --> M
 L --> M
 M --> E[ByteTrack or Deep SORT]
 M --> F[SQLite events]
 E --> F
 E --> G[Overlays and zone analytics]
 F --> H[Analytics and Overview]
 C --> J[Performance Lab benchmarks]
```

## Run locally

Requirements: Python 3.12, Node.js 22 and a modern browser. Model weights download automatically on first use.

```bash
git clone https://github.com/yasmeenmh90-beep/CodeAlpha_ObjectDetectionAndTracking.git
cd CodeAlpha_ObjectDetectionAndTracking/backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-vision.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8004
```

In a second terminal, from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open http://127.0.0.1:5174. The API documentation is at http://127.0.0.1:8004/docs.

## Configuration

Copy `backend/.env.example` to `backend/.env` and restart the backend after changes.

| Variable | Default | Purpose |
|---|---|---|
| `MODEL_NAME` | `yolo11n.pt` | Standard model: `yolo11s.pt` / `yolo11m.pt` for higher accuracy, `yolov8s-oiv7.pt` for 601 classes |
| `DEVICE` | `auto` | `auto` (CUDA → MPS → CPU), `cpu`, `mps` or `cuda` |
| `VISIONTRACK_WARMUP` | `1` | Load the model at startup so the first frame is instant |
| `MY_OBJECTS_IGNORE` | `book` | Trained classes to leave to the standard model |
| `LABEL_ALIASES` | `cell phone=iPhone` | Rename labels everywhere (comma separated `from=to` pairs) |

Tips: wait for *Model loaded* in the header before starting the camera, use about 25 % confidence with the YOLOE modes, and keep objects front-lit and fully in view for the highest confidence.

## Verification

```bash
# backend (activated environment)
python -m pytest -q          # 37 tests
python -m ruff check app tests training
# frontend
npm test                     # 19 tests
npm run build
```

CI runs the API contract, inference merge, analytics, geometry and preference tests, linting and the TypeScript production build on every push.

## Documentation

- [Custom model: training and metrics](backend/training/README.md)
- [API documentation](docs/API.md)
- [Five-minute demo script](docs/DEMO.md)
- [Final audit and acceptance checklist](docs/FINAL-AUDIT.md)
- [Screenshot capture workflow](docs/SCREENSHOTS.md)

## Security note

VisionTrack AI is designed to run locally and has no authentication, so keep it on your own machine and do not expose the ports publicly. Settings, zones and alerts are stored in the browser.

## Internship

CodeAlpha · Artificial Intelligence Internship · Task 04: Object Detection and Tracking.
