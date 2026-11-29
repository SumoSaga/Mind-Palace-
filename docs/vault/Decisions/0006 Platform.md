---
type: decision
date: 2026-11-26
status: accepted
---
# 0006 Platform

**Decision:** Web app, installable as a PWA. Devices join by QR code or link. TVs are display surfaces, not editing stations.

**Context:** One codebase reaches PC, laptop, phone, tablet and TV through the browser. Source: `SPEC.md` in the repo (planning interview of 2026-11-26), imported into the vault on 2026-11-29.

**Alternatives considered:** Native desktop app, native mobile apps, Electron. Rejected as multiple codebases for one person.

**Consequences:** Some limits are browser limits: most sites can't be embedded, Google sign-in only works on registered origins.

**Related:** [[Decision Log]], [[Repository]]
