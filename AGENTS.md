# AGENTS.md - Core Project Intelligence & Execution Gate

> **CRITICAL MANDATE FOR CODING AGENTS (Codex, Antigravity, Claude, OpenCode):**
> Every prompt, instruction, and edit performed in this project MUST strictly comply with this document.

---

## 🏛️ LAYER 1: ANDREJ KARPATHY GUIDELINES (Think Before Coding)

- **Think Before Coding:** State assumptions explicitly before implementing. If requirements are ambiguous, present options and trade-offs rather than picking silently. Stop and ask if confused.
- **Simplicity First:** Implement the minimal code that solves the problem. No speculative features, single-use abstractions, or premature generalizations. 200 lines -> 50 lines.
- **Surgical Changes:** Edit ONLY lines directly related to the user request. Do not format, "improve", or refactor untouched code. Clean up only orphans created by your changes.
- **Goal-Driven Execution:** Transform tasks into declarative, verifiable success criteria and verify before completion.

---

## 🚫 LAYER 2: ANTI-SLOP FILTER (Active: 'During' Mode)

- **Absolute Design Bans & All-Time Rules (MANDATORY):**
  1. **No Tag Above Every Section:** Skip section tags / eyebrow badges completely all the time (R-41).
  2. **No Gradient Borders, Text, or Card Backgrounds:** Zero gradient borders, zero gradient text styling (`bg-clip-text`), and zero gradient backgrounds on cards (cards must have clean, solid backgrounds) (R-42).
  3. **No Text Clutter / Simple & Minimal Text:** Never clutter with dense text; use simple, minimal copy with clear visual hierarchy so meaning is grasped immediately (R-43).
  4. **Intuitive Interactivity & Good UX Over Text:** Instead of text overload, make the design interactive, self-explanatory, and intuitive with minimal text using smart UX (tabs, toggles, accordions, progressive disclosure) (R-44).
  5. **Descriptive Reusable Variables First & 100% Ban on Section Variables:** At the start, define descriptive reusable variables for colors, typography, and spacing (`--heading-h1`, `--paragraph-size`, `--color-primary`, `--space-md`) and reuse them site-wide; 100% ban on creating variables per section (e.g. `--about-heading-h1` is forbidden) (R-45).
  6. **Zero Monospace Fonts:** Absolute 100% ban on monospace fonts anywhere in design or typography (R-46).
- **UI Slop Banned:** No generic AI startup templates (centered 3-card glowing grids, radial mesh gradients, purple/blue glow backgrounds, floating glass cubes, fake terminal cards). Require `DESIGN.md` or brand identity for styling. SVG icons only (no emoji as icons).
- **Copy Slop Banned:** Zero AI buzzwords (*delve, streamline, tapestry, testament, beacon, empower, unlock, seamless, game-changer, elevate, revolutionize, unleash, robust, cutting-edge, synergy, paradigm, journey*). Zero fabricated metrics, statistics, or customer testimonials.
- **Code Comment Slop Banned:** No separator lines (`// =======`), no obvious restatements (`// return true`), no workflow narration (`// Step 1: ...`), no vague TODOs.

---

## 🎨 LAYER 3: UI/UX PRO MAX INTELLIGENCE

Strict execution priority order:
1. **Accessibility (CRITICAL):** WCAG AA 4.5:1 contrast, visible focus rings, keyboard navigability, ARIA labels.
2. **Touch & Interaction (CRITICAL):** 44×44px minimum target, 8px spacing, responsive feedback.
3. **Performance (HIGH):** Reserve image/layout space (CLS < 0.1), lazy load below fold.
4. **Style Selection (HIGH):** Coherent product aesthetic, SVG icons only.
5. **Layout & Responsive (HIGH):** Mobile-first breakpoints, zero horizontal overflow.
6. **Typography & Color (MEDIUM):** 16px body, 1.5 line height, semantic tokens, avoid gray-on-gray.
7. **Animation (MEDIUM):** 150-300ms transitions, respects `prefers-reduced-motion`.
8. **Forms & Feedback (MEDIUM):** Explicit labels, adjacent error alerts.
9. **Navigation Patterns (HIGH):** Predictable history/back navigation, deep linking.
10. **Charts & Data (LOW):** Accessible palettes and tooltips.

Local search tool: `python3 .agent/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain <domain>`

---

## ⚡ LAYER 4: AGENTIC SKILLS (AAS) & MODULAR ROUTING

- Modular skills are available in `.agent/skills/` (also symlinked in `.agents/skills/` and `.claude/skills/`).
- Full AAS Catalog (2,955+ skills) index: `python3 .agent/aas/search_skills.py "<keyword>" [limit]`

---

## 📱 MOBILE OTA UPDATES (Self-Hosted, Zero-Cost)

- The Expo app (`mobile/`) uses self-hosted OTA updates via `expo-updates` served by the Next.js backend (`/api/v1/mobile-updates/manifest` and `/api/v1/mobile-updates/assets`).
- **After any UI, design, or JS/TS change in `mobile/`**, export the updated bundle before deploying:
  ```bash
  cd mobile && npm run ota:publish
  ```
  This exports Android + iOS bundles into `ota-bundles/<runtimeVersion>/` for the Next.js server to serve.
- **When a new native APK/IPA build is required:** Adding a new native dependency, changing native config in `mobile/app.json`, or changing `runtimeVersion`.
- **Production builds:** Must be built with `EXPO_PUBLIC_API_URL=<live-nextjs-url>` so both API calls and OTA update checks point to the live server.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
