---
type: decision
date: 2026-11-29
status: accepted
---
# 0016 Vault copy in the repo

**Decision:** The repo keeps a read-only copy of this vault at `docs/vault/`. The vault stays the source of truth. The copy exists so Claude sessions that can't reach Hayden's PC (cloud sessions, phone) can still read every decision and the current progress.

**Context:** [[0015 Vault records everything]] only works if every session can read the vault, but the vault lives only on Hayden's PC (Google Drive). Hayden, 2026-11-29: "Lets do that yes."

**How it works:**
- Whoever changes the vault refreshes `docs/vault/` in the same piece of work: copy every note except `.obsidian/`, then commit.
- Nobody edits `docs/vault/` directly. A session that can't reach the PC records new decisions in its reply, or in a pull request description, and they're written into the vault when the PC is next connected.
- `docs/vault/README.md` says this at the top of the folder.

**Alternatives considered:**
- Only work on Mind Palace with the PC connected. Rejected: it leaves the phone and cloud sessions unable to read decisions.
- Move the vault into the repo as the source of truth. Rejected: Hayden wants the vault on-device in Obsidian ([[0002 Vault as source of truth]]).

**Consequences:**
- The repo is public, so the vault copy is public too. Making the repo private is still an open question.
- The copy can lag behind the vault if a refresh is skipped. Check `Progress.md`'s date against the vault's.

**Related:** [[Repository]], [[Decision Log]]
