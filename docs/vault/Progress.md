---
type: progress
updated: 2026-11-29
---
# Progress

Update this at the end of every work session that changes the code. Newest entries first in the log.

## Current state (from the repo's README, 2026-11-28, commit bbbb569)
- **Step 1, foundation:** done (first slice). Infinite Desk, live sync, device dock, Stages, Overview view with drag between devices, QR / 6-digit pairing.
- **Step 2, manual layout tool:** first slice. Page presets, frames, 24 bundled fonts, bleed and crop marks, print / PDF, card sheet tiling, double-sided, data-driven cards, print-service presets, background removal and refine brush.
- **Step 3, linked text and Google Docs bridge:** first slice. Linked frames, light markup, pull / refresh / push to Google Docs.
- **Step 4, suggestions and themes:** first slice. Three themes, pattern-based suggestions, optional Claude ranking.
- **Step 5, fuller image editor:** not started.
- **Step 6, everything else:** partly. PDF reader, video, live embeds, Drive library and folders, 3D models, browser window. Roles, Illustrator round trip and CMYK not built.
- **Hosting:** Dockerfile and `fly.toml` exist, never deployed. Postponed ([[0013 v1 is the home network version]]).

## v1 finish line ([[0014 v1 finish line]])
| Criterion | State |
|---|---|
| Devices stay paired without re-pairing | Not yet tested over a week |
| Sends arrive under a second, never lost | Not yet tested |
| One real RPG product laid out and printed | Not yet done |
| Nothing lost after a PC restart | Not yet tested |

## Known gaps
- Google Drive and Docs sign-in only work on the PC (`localhost:5173`), not on phones or the laptop.
- Deleting an item doesn't delete its uploaded file.
- No way to disconnect a single device.

## Log
- 2026-11-29: Decision 0016, vault copy in the repo at `docs/vault/`. Pull request #1 opened with CLAUDE.md and the copy: https://github.com/SumoSaga/Mind-Palace-/pull/1
- 2026-11-29: Vault brought up to date with the repo. Decisions 0003 to 0015 recorded. CLAUDE.md drafted (`Drafts/CLAUDE.md`).
