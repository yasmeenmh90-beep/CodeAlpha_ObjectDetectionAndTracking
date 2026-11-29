# Acceptance and submission checklist

Automated Phase 8 CI passed. The following checks require actual local execution; do not mark them complete until observed.

- [ ] Install vision dependencies and download YOLO weights.
- [ ] Image detection produces correct visible boxes and confidence.
- [ ] Webcam permission, start, stop and release work.
- [ ] Local video plays and returns annotated sampled frames.
- [ ] ByteTrack and Deep SORT retain IDs across successive visible frames.
- [ ] ROI entry/exit and both crossing directions match a controlled sample.
- [ ] Heatmap updates and resets on restart.
- [ ] Analytics records persist after backend restart.
- [ ] CSV export and confirmed deletion work.
- [ ] Settings persist and fullscreen works in supported browser.
- [ ] Desktop and narrow layouts remain usable.
- [ ] Run pytest, Ruff, npm test, build and npm audit.
- [ ] Capture actual screenshots and add them to README.
- [ ] Record demo video and verify playback.
- [ ] Confirm public repository contains no credentials or private media.
- [ ] Submit repository URL and required demo video to internship portal.

Record actual results and hardware details; report limitations honestly. No deployment is required by this project plan.
