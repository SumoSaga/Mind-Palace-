---
type: decision
date: 2026-11-29
status: accepted
---
# 0013 v1 is the home network version

**Decision:** v1 is Mind Palace running on the home PC and used by Hayden's devices over home Wi-Fi. Hosting on Fly.io is postponed until the home version works well.

**Context:** Claude recommended making hosting part of v1, because a phone can only reach Mind Palace on home Wi-Fi. Hayden, 2026-11-29: "for now Im postponing the Fly.io until I can get the home wifi version to work well."

**Alternatives considered:**
- v1 = build steps 1 to 4 plus hosting on Fly.io. Rejected for now: hosting adds sign-in, secrets and cost before the core works well.

**Consequences:**
- The existing Dockerfile and `fly.toml` stay, but are not worked on.
- Home setup relies on QR / 6-digit pairing, not Google sign-in.
- Known gap [Certain, from README]: the Google Drive Library and Docs sign-in only work on the PC itself (`localhost:5173`), so phones and the laptop can't use Drive or the Docs bridge at home.
- "Works well" still needs a concrete definition. See [[Open Questions]].

**Related:** [[0007 Storage and sync]], [[0012 Build order]], [[Decision Log]]
