---
type: decision
date: 2026-11-26
status: accepted
---
# 0012 Build order

**Decision:** 0 Design (Figma system, 3 to 4 mockups). 1 Foundation (Desk, sync, dock, Stages). 2 Manual layout tool. 3 Linked text frames and the Google Docs bridge. 4 Layout suggestions and two themes. 5 Fuller image editor. 6 Everything else (PDF viewer, Docs embed, video, roles, print presets, data-driven cards, Illustrator round trip).

**Context:** Each step is usable before the next starts; linked text is its own milestone because it is the hardest engineering. Source: `SPEC.md` in the repo (planning interview of 2026-11-26), imported into the vault on 2026-11-29.

**Alternatives considered:** Building the suggestions/AI layer first.

**Consequences:** As of 2026-11-28 the code has first slices of steps 1 to 4 and parts of 6 (PDF, video, presets, data cards, Drive library, 3D models, browser window). Step 5 and the Illustrator round trip have not started.

**Related:** [[Decision Log]], [[Repository]]
