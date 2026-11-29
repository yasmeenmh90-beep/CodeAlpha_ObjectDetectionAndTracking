# API reference

Base URL: http://127.0.0.1:8004. Interactive schema: /docs.

| Method | Path | Purpose |
|---|---|---|
| GET | /api/health | Health and version |
| GET | /api/system | Host metrics |
| GET | /api/dashboard | In-memory inference metrics |
| GET | /api/models | Model configuration |
| POST | /api/detect/image | Multipart file and confidence (0.05–0.95) |
| POST | /api/tracking/sessions?algorithm=bytetrack | Create tracking session; deep_sort also supported |
| POST | /api/tracking/sessions/{session_id}/frame | Multipart tracked frame |
| DELETE | /api/tracking/sessions/{session_id} | Close session |
| GET | /api/analytics | Aggregate stored observations |
| GET | /api/history | Latest 100 events |
| DELETE | /api/history | Delete all stored events |

Image inference returns objects, count, latency_ms and annotated_image (JPEG data URL). Tracking objects additionally include id and trajectory. Sessions expire after ten minutes of inactivity and are limited to four. Common errors: 400 invalid image, 413 oversized upload, 422 invalid parameters, 404 expired tracking session, 429 session limit, 503 unavailable inference dependencies or runtime failure.

Example: `curl -F file=@sample.jpg -F confidence=0.5 http://127.0.0.1:8004/api/detect/image`

Use only on localhost. History deletion is destructive.
