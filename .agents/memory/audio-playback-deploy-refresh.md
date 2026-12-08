---
name: Audio playback after deployment
description: A stale open browser session can keep requesting private recordings with an obsolete identifier after a deployment.
---

After a playback-route fix is deployed, already-open learner or assessor tabs may continue using the previous JavaScript bundle. That can keep sending the recording ID where the API expects the feedback-share ID.

**Why:** Production logs showed upload completion succeeding while an old session requested playback with a different ID; the user confirmed a hard refresh restored playback.

**How to apply:** After publishing a recording-playback fix, ask both learner and assessor to refresh their open pages before retesting. If a fresh session still gets a 404, investigate the share ID and storage relationship rather than assuming a stale bundle.
