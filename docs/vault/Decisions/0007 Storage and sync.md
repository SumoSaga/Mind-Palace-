---
type: decision
date: 2026-11-26
status: accepted
---
# 0007 Storage and sync

**Decision:** Cloud hosted. Designed so offline editing can be added later. Large files stay online-only longest. Video is linked (e.g. YouTube) rather than stored at first.

**Context:** A hosted relay is what lets every device see the same workspace live. Source: `SPEC.md` in the repo (planning interview of 2026-11-26), imported into the vault on 2026-11-29.

**Alternatives considered:** Local-only (no cross-device), peer-to-peer only (unreliable across networks).

**Consequences:** Workspace is a Yjs document relayed by the Mind Palace server; files live in a server file store. Must run as one machine (see `fly.toml`).

**Related:** [[Decision Log]], [[Repository]]
