---
type: decision
date: 2026-11-26
status: accepted
---
# 0010 Devices, Desk and Stages

**Decision:** The Desk is the shared infinite canvas. Each device has a Stage holding items sent to it. Sending is a move, not a copy: an item is in exactly one place, and a marker holds its home on the Desk. Stages lay themselves out, are saved while a device is away, and collaborators' devices get Stages too.

**Context:** This is how 'send things between devices' works: you move an item to a device rather than transferring a file. Source: `SPEC.md` in the repo (planning interview of 2026-11-26), imported into the vault on 2026-11-29.

**Alternatives considered:** Copy-on-send, or a separate transfer panel like AirDrop.

**Consequences:** Since built: an Overview view (one panel per device, drag thumbnails between devices) is now the default on computers.

**Related:** [[Decision Log]], [[Repository]]
