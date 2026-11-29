---
type: decision
date: 2026-11-26
status: accepted
---
# 0009 Engine and stack

**Decision:** Own canvas engine on permissively licensed libraries, not a whiteboard toolkit. TypeScript web app (React + Vite), Yjs for sync, a Node server for sign-in, storage and relay, Claude for layout suggestions.

**Context:** Owning the core canvas matters for the layout tool's precision; a slower, rougher start was accepted in exchange. Source: `SPEC.md` in the repo (planning interview of 2026-11-26), imported into the vault on 2026-11-29.

**Alternatives considered:** A whiteboard toolkit such as tldraw or Excalidraw. Rejected to keep control of the core and avoid licence limits.

**Consequences:** Current code: React 19, Vite, TypeScript, Yjs + y-websocket, pdf.js, three.js, transformers.js, Anthropic SDK. Hosting target Fly.io.

**Related:** [[Decision Log]], [[Repository]]
