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
| Detection Studio | Object detection from the browser camera or a local video file (playback, detection timeline, annotated export) |
| Tracking Lab | ByteTrack / Deep SORT, IDs, trajectories and inspector |
| Zone Intelligence | Polygon zones, crossing counts, dwell and heatmaps |
| Analytics | Date/class filters, confidence and session reports |
| Performance Lab | YOLO11 n/s/m benchmarks on CPU/CUDA/MPS with live CPU, memory and accelerator telemetry |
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

## Troubleshooting: slow or inaccurate camera detection

- **First frame is slow.** The backend now loads YOLO in the background at startup. Wait until the header/Overview shows *Model loaded* before pressing Start. Set `VISIONTRACK_WARMUP=0` to disable this.
- **Choose the device.** By default the backend uses CUDA, then Apple MPS, then CPU. Add `DEVICE=cpu` (or `mps`, `cuda`) to `backend/.env` and restart the backend. Performance Lab shows the active device and lets you run the same image on CPU and MPS: if the detected objects differ, keep `DEVICE=cpu`.
- **Objects outside COCO (pen, rose, earphones, sunglasses…).** The standard YOLO11 model only knows COCO's 80 classes. In Detection Studio choose **Model → Everyday objects** (YOLOE prompt-free, ~4,585 classes, also returns scene labels) or **Custom** and type the names to find. Open-vocabulary scores are lower, so use about 25 % confidence; Custom downloads YOLOE's text encoder (~570 MB) on first use, and both modes are roughly 4× slower than the standard model. Tracking, Zones and Multi-Camera keep using the standard model.
- **Accuracy.** `yolo11n` is the fastest but least accurate model and can mislabel partly visible people. Set `MODEL_NAME=yolo11s.pt` in `backend/.env` for better accuracy at roughly twice the latency, and try a confidence of 0.3–0.4 for small or distant objects.
- **Bigger fixed vocabulary, no typing.** Set `MODEL_NAME=yolov8s-oiv7.pt` (or `yolov8m-oiv7.pt`) in `backend/.env` to use Ultralytics' Open Images V7 model: 601 classes including rose, flower, drink and headphones, roughly 5–10× slower than `yolo11n`. Small hand-held items such as pens, AirPods or sunglasses can still be missed in dim light.
- **Your own objects (trained).** Detection Studio → **Model → Standard + My objects** runs the standard model plus a small YOLO11n model fine-tuned on eight personal objects: book, water bottle, pen, sunglasses, flower, Apple Watch, AirPods and perfume (`backend/models/my_objects.pt`). The trained "book" class is switched off by default (`MY_OBJECTS_IGNORE=book`) because it also fired on phones and dark pillows; books still come from the standard model. Where both models box the same object, the trained label replaces COCO look-alikes (so a pen is no longer reported as "toothbrush"), while other COCO classes such as "cell phone" keep their box when they are at least as confident. It was trained on one phone video of these specific items in one room, so expect it to work best on the same items and to miss look-alikes or new settings. See [backend/training/README.md](backend/training/README.md) to retrain with more videos or other objects.
- **Lighting and distance.** Front-lit scenes with the whole object in view give the best results; very close faces or backlit windows reduce confidence.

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
