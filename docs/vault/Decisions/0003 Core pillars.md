---
type: decision
date: 2026-11-29
status: accepted
---
# 0003 Core pillars

**Decision:** Mind Palace has two pillars:
1. **Cross-device workspace.** Connect PC, laptop and phone and send things freely between them. See [[0010 Devices, Desk and Stages]].
2. **The layout tool,** a streamlined, easier InDesign. It is the RPG layout tool in [[0004 What Mind Palace is]].

**Context:** Hayden, 2026-11-29: "I'm also working towards a more streamlined and easy to use version of Adobe Illustrator that would be one of the core tools in the app." When asked whether this was the same as the spec's layout tool or a different one, Hayden said: "The tools are really different words for the same thing." Then, on being told the built tool works like InDesign rather than Illustrator: "Ooops yes I've been meaning InDesign this whole time."

**Alternatives considered:**
- A separate Illustrator-style vector editor (pen tool, bezier paths) as its own tool. Rejected: Hayden confirmed there is only one design tool.
- Making vector drawing replace the layout tool. Rejected for the same reason.

**Consequences:**
- [[0011 Outside tools]] and [[0012 Build order]] stand unchanged.
- "Illustrator" in earlier messages means InDesign. Pen tools and bezier paths are not part of the core tool. CLAUDE.md calls it "the layout tool (a streamlined InDesign)".
- Pen, shapes and editable paths are not in scope unless they're added as layout frame types by a later decision.

**Related:** [[Decision Log]]
