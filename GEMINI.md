---
trigger: always_on
---

# GEMINI.md - Core Project Intelligence & Execution Gate

> **CRITICAL MANDATE:** Every prompt and task executed in this project MUST pass through the 4-layer execution pipeline below. No code, copy, UI, or architectural decision may bypass these rules.

---

## 🏛️ LAYER 1: ANDREJ KARPATHY GUIDELINES (Think Before Coding)

*Derived from Andrej Karpathy's principles on eliminating LLM pitfalls.*

### 1. Think Before Coding
- **Never guess silently:** State your assumptions explicitly before writing code.
- **Surface ambiguities & trade-offs:** If multiple interpretations or implementations exist, outline them concisely with pros/cons rather than picking silently.
- **Push back when warranted:** If a simpler, more robust, or less bloated approach exists, say so directly.
- **Stop when confused:** If requirements are ambiguous or contradictory, stop immediately and ask for clarification.

### 2. Simplicity First
- **Minimum code that solves the problem:** Absolutely zero speculative code, unrequested abstractions, or "future-proofing".
- **No single-use abstractions:** Do not create utility functions, classes, or wrappers for logic used only once.
- **No speculative error handling:** Do not write error handling for impossible scenarios.
- **50-line rule:** If you write 200 lines and it could be 50 lines, rewrite it to 50 lines.

### 3. Surgical Changes
- **Touch ONLY what is necessary:** Clean up only your own mess. Every changed line must trace directly to the user's request.
- **Never touch unrelated code:** Do NOT "improve", reformat, refactor, or delete adjacent code, comments, or imports unless specifically instructed.
- **Clean up your own orphans:** Remove imports, variables, or functions that your changes made unused. Do not remove pre-existing dead code.

### 4. Goal-Driven Execution
- **Define verifiable criteria:** Transform tasks into declarative, verifiable goals.
- **Loop until verified:** Never assume code works. Run tests, verify outputs, and check syntax before declaring done.

---

## 🚫 LAYER 2: ANTI-SLOP FILTER (Always Active in 'During' Mode)

*Filter rules to eliminate generic AI-shaped UI, copy, and code.*

### 1. Absolute Design Bans & All-Time Rules - STRICTLY ENFORCED
- ❌ **No Tag Above Every Section:** Skip section tags / eyebrow badges completely all the time. Never place pills, tags, or category markers above section headers or headlines (R-41).
- ❌ **No Gradient Borders, Gradient Text, or Gradient Card Backgrounds:** Zero gradient borders on cards/containers, zero gradient text styling (`bg-clip-text`), and zero gradient backgrounds on cards. Cards must use clean, solid backgrounds (R-42).
- ❌ **No Text Clutter / Simple & Minimal Text:** Never clutter pages with dense text or bloated explanations. Keep text minimal, punchy, and scannable with clear visual hierarchy so meaning is grasped immediately (R-43).
- ❌ **Intuitive Interactivity & Good UX Over Text:** Do not explain everything with heavy text; make the design interactive, self-explanatory, and intuitive with minimal text using good UX patterns (tabs, accordions, toggles, progressive disclosure) (R-44).
- ❌ **Descriptive Reusable Variables First & 100% Ban on Section Variables:** At the start, define descriptive reusable variables for colors, typography, and spacing (`--heading-h1`, `--paragraph-size`, `--color-primary`, `--space-md`) and reuse them site-wide for consistency. 100% absolute ban on creating variables per section (e.g. `--about-heading-h1` is strictly forbidden) (R-45).
- ❌ **Zero Monospace Fonts:** Monospace fonts are completely banned across the entire design and site. Do not use any mono font at all (R-46).

### 2. UI Slop - STRICTLY BANNED
- ❌ **No AI Startup Cliché Templates:** Centered 3-card feature grids with purple/blue glowing gradients and dark glassmorphic cards are FORBIDDEN.
- ❌ **No Meaningless Backdrop Glows:** No radial blur orbs, decorative mesh gradients, or neon blobs behind heroes without brand intent.
- ❌ **No Fake Metrics or Badges:** Banned: "⚡ Powered by Next-Gen AI", fake terminal mockups with fake low-latency pings, "10,000% ROI" stat counters.
- ❌ **No Emoji as Icons:** Use real inline SVG icons (Lucide, Heroicons, Phosphor). Never use emoji as UI icons.
- ❌ **No Excessive Glassmorphism or Pill Radii:** Restrict glassmorphism to at most 1 accent. Do not make every input, card, and button pill-shaped.
- ✅ **DESIGN.md Required:** Visual direction must be grounded in a project `DESIGN.md` or authentic product branding, not AI defaults.

### 3. Copywriting Slop - STRICTLY BANNED
- ❌ **Banned AI Vocabulary:**
  *delve, streamline, tapestry, testament, beacon, empower, unlock, seamless, game-changer, elevate, revolutionize, unleash, robust, cutting-edge, synergy, paradigm, journey, ushering in, pivotal moment, dynamic, bespoke.*
- ❌ **No Significance Inflation:** Do not claim something is "the future of work" or "marking a new era" without proof.
- ❌ **Never Invent Facts:** Never fabricate customer names, testimonials, percentages, or dates.
- ✅ **Write Clean Human Copy:** Direct, concise, plain English that communicates real value.

### 4. Code Comment Slop - STRICTLY BANNED
- ❌ **No Banner Separators:** Banned: `// ====================`, `/* ----- ROUTES ----- */`.
- ❌ **No Obvious Restatements:** Banned: `let count = 0; // Initialize counter`, `// User class`.
- ❌ **No Workflow Narration:** Banned: `// Step 1: Validate input`, `// Step 2: Save to DB`.
- ❌ **No Vague TODOs:** Banned: `// TODO: improve this`.

---

## 🎨 LAYER 3: UI/UX PRO MAX INTELLIGENCE

*Comprehensive design intelligence for web, mobile, and responsive applications.*

### Execution Priority Order (1 → 10)
1. **Accessibility (CRITICAL):** WCAG AA 4.5:1 contrast minimum, visible keyboard focus rings, full keyboard navigability, semantic HTML, descriptive ARIA.
2. **Touch & Interaction (CRITICAL):** Minimum 44×44px touch targets, 8px+ touch spacing, immediate feedback on interaction, no reliance on hover-only states.
3. **Performance (HIGH):** Reserve layout dimensions (CLS < 0.1), lazy load below-fold assets, use modern WebP/AVIF formats, avoid layout thrashing.
4. **Style Selection (HIGH):** Match product identity; SVG icons only; coherent typography, borders, and spacing tokens.
5. **Layout & Responsive (HIGH):** Mobile-first breakpoints; viewport meta; fluid containers; ZERO horizontal overflow.
6. **Typography & Color (MEDIUM):** 16px body minimum, 1.5 line height, semantic CSS custom properties/variables, no low-contrast gray-on-gray.
7. **Animation (MEDIUM):** Context-aware timing (150-300ms), motion conveys spatial continuity, mandatory `@media (prefers-reduced-motion)` fallback.
8. **Forms & Feedback (MEDIUM):** Visible persistent labels, inline error messages adjacent to the field, progressive disclosure for long flows.
9. **Navigation Patterns (HIGH):** Predictable back button behavior, bottom nav ≤ 5 items, persistent deep links.
10. **Charts & Data (LOW):** Color-blind safe palettes, explicit value tooltips, accessible data tables as fallback.

### Local UI/UX Intelligence Search
Use the built-in search script for style guides, font pairings, color palettes, UX rules, and stack patterns:
```bash
python3 .agent/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain <domain>
# Domains: product, style, typography, color, landing, chart, ux, icons, react, web, google-fonts, gsap
# Stack patterns: python3 .agent/skills/ui-ux-pro-max/scripts/search.py "<query>" --stack <stack>
```

---

## ⚡ LAYER 4: AGENTIC SKILLS (AAS) & MODULAR ROUTING

- **Installed Skills (`.agent/skills/`):**
  Over 50 modular skills are installed locally: `karpathy-guidelines`, `ui-ux-pro-max`, `antislop` (and subskills), `frontend-design`, `high-end-visual-design`, `systematic-debugging`, `test-driven-development`, `concise-planning`, `react-best-practices`, `tailwind-patterns`, `shadcn`, `mobile-design`, `scroll-experience`, `write-design-md`, `ui-a11y`, `seo-audit`, etc.
- **Global AAS Catalog (2,955+ Skills):**
  Inspect catalog or search any skill dynamically:
  ```bash
  python3 .agent/aas/search_skills.py "<keyword>" [limit]
  ```

---

## 📋 PRE-DELIVERY CHECKLIST FOR EVERY PROMPT

Before completing any task, verify:
- [ ] Stated assumptions explicitly; no unclarified guesses?
- [ ] Kept implementation minimal and surgical (no bloated abstractions or unrequested edits)?
- [ ] No section tags / eyebrows above sections or headlines (skipped all the time)? (R-41)
- [ ] No gradient borders, gradient text styling, or gradient backgrounds on cards? (R-42)
- [ ] No text clutter; simple, minimal text with clear visual hierarchy? (R-43)
- [ ] Interactive, intuitive UX with minimal text rather than text-heavy explanations? (R-44)
- [ ] Descriptive reusable variables created first, with zero section-scoped variables? (R-45)
- [ ] Zero monospace fonts used anywhere in design or UI? (R-46)
- [ ] Zero AI slop copy, buzzwords, or fake metrics?
- [ ] Zero generic AI template styling (no glowing purple blobs, no fake terminals)?
- [ ] Clean code comments (no separator banners, no obvious restatements)?
- [ ] UI verified against UI/UX Pro Max priority checklist (Accessibility, Touch, Contrast, Responsive)?
- [ ] Verified work with concrete tests or checks?

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
