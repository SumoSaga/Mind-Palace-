---
type: decision
date: 2026-11-26
status: accepted
---
# 0005 Audience

**Decision:** Built for one user (Hayden) first. The data model supports other users and shared spaces from the start: every space has an owner and a members list.

**Context:** Solo use keeps v1 small; designing owner/members in from day one avoids a painful migration when sharing is added. Source: `SPEC.md` in the repo (planning interview of 2026-11-26), imported into the vault on 2026-11-29.

**Alternatives considered:** Single-user-only data model (cheaper now, costly later). Multi-user from v1 (too much scope).

**Consequences:** Viewer and Editor roles are not built yet; everyone allowed in can edit.

**Related:** [[Decision Log]], [[Repository]]
