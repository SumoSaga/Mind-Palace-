# Mind Palace

A workspace that spans Hayden's devices (PC, laptop, phone, tablet, TV). Documents, images, PDFs, videos and tools sit on a shared canvas and move between devices. The core design tool is the **layout tool**: a streamlined, easier InDesign for tabletop RPG books, sheets and cards. If Hayden says "Illustrator" about it, that means this tool. Pen tools and bezier paths are not part of it.

## Where decisions and progress live (read this first)

- **The MP Obsidian vault is the source of truth** for every decision, change and piece of progress: `C:\Users\htuck\My Drive\Software Design\Mind Palace\MP Vault`.
- **Before any design decision or design discussion,** read `Home.md`, `Progress.md`, `Decision Log.md` and `Open Questions.md` there.
- **If you can't reach Hayden's PC,** read the read-only copy in the private repo [`SumoSaga/Softwre-Vults`](https://github.com/SumoSaga/Softwre-Vults), folder `Mind Palace/`. Never edit that copy. Put new decisions in your reply or in the PR description, so they can be written into the vault later.
- **After changing the vault,** refresh `Softwre-Vults/Mind Palace/` in the same piece of work: copy every note except `.obsidian/`, then commit and push. Never put vault notes in this repo; it is public.
- **When Hayden confirms a decision,** add a note in `Decisions/` (from `Templates/Decision.md`), add a row to `Decision Log.md`, and update `Open Questions.md`.
- **At the end of any session that changes code,** update `Progress.md` with what was built, what's next, and the state of the v1 finish line.
- `SPEC.md` in this repo is the 2026-11-26 spec, and the vault imports it as notes 0004 to 0012. If the two disagree, the vault wins. Tell Hayden so `SPEC.md` can be updated.
- Don't invent product decisions. If something isn't in the vault or `SPEC.md`, ask.

## Settled decisions (summary, see the vault for reasons)

- One user first. The data model already has an owner and a member list on every space.
- Web app, installable as a PWA. TVs are display only.
- Cloud hosted with a single Node server: it relays live changes, saves workspaces and holds files. Offline editing can be added later.
- Google sign-in on the hosted app. At home, devices pair by QR code or a 6-digit code.
- We build our own canvas engine on permissively licensed libraries. **Do not add a whiteboard toolkit** (tldraw, Excalidraw and similar).
- The Desk is the shared canvas. Each device has a Stage. **Sending is a move, not a copy:** an item lives in exactly one place, and a marker holds its home on the Desk.
- Illustrator and Photoshop: a round trip to the real apps, later. No full painting editor inside Mind Palace.
- **v1 is the home network version:** the PC runs the server, and other devices join over home Wi-Fi. Fly.io hosting (Dockerfile, `fly.toml`) is postponed. Don't work on it unless asked. v1 is done when four things hold for a week of real use: devices stay paired, sends arrive in under a second and are never lost, one real RPG product is laid out and printed, and nothing is lost after a PC restart.
- Build order: foundation → manual layout tool → linked text and the Google Docs bridge → layout suggestions and themes → fuller image editor → everything else.

## Stack

TypeScript (strict), React 19, Vite. Live sync uses Yjs over `y-websocket`, with `y-indexeddb` as each browser's local copy. The server is plain Node ESM in `server/` (`ws`, `zod`). Other libraries: pdf.js, three.js for 3D models, transformers.js for on-device background removal, and the Anthropic SDK for the optional layout ranking.

## Commands

```
npm install
npm run dev        # Vite on :5173 plus the Mind Palace server on :1234
npm run typecheck  # tsc
npm run build && npm start   # production: one process serves everything on PORT
node scripts/test-<name>.mjs # cards, gdocs, gdocs-push, link, pairing, library, browse, server, server-e2e (after a build)
```

The test scripts import `.ts` files directly, so they need a Node version that strips types (22.18+ or 23.6+). Run the script for the area you changed. There is no test runner.

## Code map

- `src/store.ts`: the workspace state (a Yjs document) and the item operations. Change the data model here.
- `src/sync.ts`: the connection to the server and the list of devices.
- `src/App.tsx`, `src/Overview.tsx`, `src/Stage.tsx`, `src/Desk.tsx`, `src/Dock.tsx`: the views and the device dock.
- `src/ItemView.tsx`: moving, resizing, rotating and editing text for any item or frame.
- `src/LayoutEditor.tsx`, `src/PrintView.tsx`, `src/flow.ts`, `src/markup.ts`, `src/themes.ts`, `src/suggest.ts`: the layout tool.
- `src/gdocs/`, `src/library/`: Google Docs and Drive. `src/cards/`: data-driven cards. `src/bg/`: background removal.
- `server/`: the sync relay (`sync-server.mjs`), pairing, sign-in, file store, link checker, `/browse` proxy and AI ranking.

## Rules

- **Run as one server machine only.** The live workspace is held in memory, so never scale it out.
- Runtime data lives in `data/` (workspaces, files, `pairing.key`), which git ignores. Never commit it.
- Secrets come only from environment variables or `.env.local`: `ANTHROPIC_API_KEY`, `GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID`, `SESSION_SECRET`, `ALLOWED_EMAILS`.
- Ask Google for the narrowest scope that works (read-only, or `drive.file`), and only when the user acts.
- Server-side fetches (link checker, browse proxy, downloads) must only reach public addresses.
- Anything that sends data to Claude must be optional, behind a button, and must not appear when there is no key.
- When you add or change a feature, update `README.md` in its current style: plain sentences, what works, then "Not built yet".
