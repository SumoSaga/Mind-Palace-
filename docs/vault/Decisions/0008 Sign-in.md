---
type: decision
date: 2026-11-26
status: accepted
---
# 0008 Sign-in

**Decision:** Google sign-in only. New devices join by scanning a QR code from a signed-in device. At home without sign-in, devices pair with a QR code or 6-digit code.

**Context:** Hayden already lives in Google (Docs, Drive), so one account covers sign-in and those integrations. Source: `SPEC.md` in the repo (planning interview of 2026-11-26), imported into the vault on 2026-11-29.

**Alternatives considered:** Email/password, other OAuth providers. Rejected as extra work for no benefit to a solo user.

**Consequences:** Hosted deploy needs `ALLOWED_EMAILS`, `GOOGLE_CLIENT_ID`, `SESSION_SECRET`.

**Related:** [[Decision Log]], [[Repository]]
