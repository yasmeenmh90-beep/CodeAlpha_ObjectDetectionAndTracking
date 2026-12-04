# Final acceptance and audit

Phase 20 source review covered navigation, inference routes, tracking lifecycle, analytics, settings and shared styling. Automated CI uses mocked inference and pure calculations; it does not exercise actual camera hardware, YOLO weights, browser recording or visual layout.

| Workspace | Manual acceptance (pending) |
|---|---|
| Overview | API status, real charts after inference, quick launch |
| Live Studio | Camera permission, start/stop/release, snapshot |
| Video Intelligence | Upload, pause/resume, seek, replay, recording export |
| Tracking Lab | Both algorithms, IDs, selection, trails and journey |
| Zone Intelligence | Draw polygon and line, save, crossings and dwell |
| Analytics | Date/class filters, real confidence, PDF/CSV/JSON |
| Model Playground | CPU and available accelerator, model comparison |
| System Monitor | CPU/RAM and host data |
| Detection History | Export and clear with confirmation |
| Multi-Camera | Two videos then four, independent stop, alert transitions |
| Settings | Six themes, reload persistence, import/export, reset |

## Security and performance boundaries

Local-only service; bind to 127.0.0.1. Trusted-host checks and restricted CORS are not authentication. No public deployment, multi-user isolation, rate limiting or formal penetration test. Uploads are bounded by decoded pixel and application byte checks, not a reverse-proxy body limit. SQLite retains up to 10,000 events. Tracking is limited to four sessions and serialized inference; dashboard polling is sequential. Model downloads and dependency vulnerabilities require independent review. Actual throughput and tracking accuracy are not certified.

## Submission checklist

- [ ] CI green for final main commit
- [ ] All eleven manual workspace checks above
- [ ] Real CPU/MPS or CUDA benchmark evidence
- [ ] Actual screenshots and demo recording, with consent for footage
- [ ] Confirm no credentials, private footage, model weights or local database committed
- [ ] Verify README links and clone instructions
- [ ] Submit repository and demo to internship portal
