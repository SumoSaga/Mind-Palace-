---
type: decision
date: 2026-11-29
status: accepted
---
# 0015 Vault records everything

**Decision:** Every change, decision, and piece of progress or project information goes into this vault. Every later conversation, thread or Claude session reads the vault before any design decision or design conversation. This widens [[0002 Vault as source of truth]] from decisions only to progress and changes as well.

**Context:** Hayden, 2026-11-29: "all changes, current progress and information we work on regarding this project is recorded in the vault and then later conversations, threads, whathave you references the vault when making future design decisions." On the same day the vault was found three days stale. The repo had a full spec and 23 commits that the vault didn't mention.

**How it works:**
- Decisions: one note per decision in `Decisions/`, plus a row in [[Decision Log]].
- Progress: [[Progress]] holds what's built, what's next, and the state of the v1 finish line. Update it at the end of any work session that changes the code.
- Open items: [[Open Questions]].
- Repo `CLAUDE.md` tells coding sessions to read the vault first and update it at the end.

**Alternatives considered:** Keeping decisions in the repo's `SPEC.md`. Rejected: that's how the vault went stale.

**Consequences:** Sessions that can't reach Hayden's PC (cloud sessions working only on the repo) can't read the vault. See [[Open Questions]].

**Related:** [[Home]], [[Decision Log]]
