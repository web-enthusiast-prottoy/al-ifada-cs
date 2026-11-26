# Graph Report - ACS  (2026-11-26)

## Corpus Check
- 139 files · ~70,802 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 61 file(s) not represented in the graph (top: (none) 45, .ttf 10, .hbc 2)
- WARNING: 61 of 256 files seen (24%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 916 nodes · 2190 edges · 60 communities (43 shown, 17 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `523ad9f5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- next
- member-dashboard.tsx
- qard.tsx
- admin/page.tsx
- mobile-updates.ts
- apply.tsx
- payments.tsx
- passbook.tsx
- expo
- returns.tsx
- package.json
- dependencies
- overview.tsx
- আল-ইফাদা কো-অপারেটিভ সেভিংস (ACS)
- Button
- AuthContext.tsx
- compilerOptions
- dependencies
- ref_react
- GEMINI.md - Core Project Intelligence & Execution Gate
- toBengaliNumerals
- CLAUDE.md - Core Project Intelligence & Execution Gate
- mobile/package.json
- slip/route.ts
- qard-application.tsx
- admin-profit-report.ts
- utils.ts
- devDependencies
- qard/page.tsx
- DESIGN.md - Al-Ifada Co-operative Savings (ACS) Design System
- lucide-react
- munafa.ts
- scripts
- passbook-export.ts
- scripts
- mobile/tsconfig.json
- AGENTS.md - Core Project Intelligence & Execution Gate
- mobile/AGENTS.md
- Welcome to your Expo app 👋
- seed.js
- app/layout.tsx
- Member revamp preview check
- tailwindcss
- expo
- postcss.config.mjs
- expo-constants@~58.0.16
- expo-glass-effect@~58.0.5
- expo-image-picker
- expo-secure-store
- expo-symbols@~58.0.5
- @expo/ui@~58.0.29
- expo-updates
- expo-web-browser@~58.1.0
- react-dom@19.3.0
- react-native-gesture-handler@~3.3.0
- react-native-screens@~4.30.1
- react-native-worklets@0.13.0
- @aws-sdk/s3-request-presigner

## God Nodes (most connected - your core abstractions)
1. `next` - 46 edges
2. `getAuthenticatedUser()` - 44 edges
3. `Button` - 32 edges
4. `MemberDashboard()` - 29 edges
5. `PaymentsScreen()` - 27 edges
6. `AcsText()` - 27 edges
7. `toBengaliNumerals()` - 26 edges
8. `toBengaliNumerals()` - 23 edges
9. `AcsAlert()` - 22 edges
10. `passbookMoney()` - 22 edges

## Surprising Connections (you probably didn't know these)
- `MemberDashboard()` --calls--> `update()`  [EXTRACTED]
  src/app/member/member-dashboard.tsx → src/app/member/qard-application.tsx
- `ApplyScreen()` --calls--> `FundIcon()`  [EXTRACTED]
  mobile/src/app/(auth)/apply.tsx → mobile/src/components/fund-icon.tsx
- `ApplyScreen()` --calls--> `useAuth()`  [EXTRACTED]
  mobile/src/app/(auth)/apply.tsx → mobile/src/context/AuthContext.tsx
- `ApplyScreen()` --calls--> `formatBDT()`  [EXTRACTED]
  mobile/src/app/(auth)/apply.tsx → mobile/src/lib/format.ts
- `ApplyScreen()` --calls--> `toBengaliNumerals()`  [EXTRACTED]
  mobile/src/app/(auth)/apply.tsx → mobile/src/lib/format.ts

## Import Cycles
- None detected.

## Communities (60 total, 17 thin omitted)

### Community 0 - "next"
Cohesion: 0.07
Nodes (52): nextConfig, prisma, { PrismaClient }, next, @prisma/client, GET(), POST(), POST() (+44 more)

### Community 1 - "member-dashboard.tsx"
Cohesion: 0.06
Nodes (50): html-to-image@1.11.13, html-to-image, MemberLoading(), MemberLoadingForView(), MemberLoadingShell(), EmptyPanel(), ErrorPanel(), formatInstallmentMonth() (+42 more)

### Community 2 - "qard.tsx"
Cohesion: 0.10
Nodes (36): Index(), styles, styles, ProfileScreen(), styles, homeIcon, passbookIcon, paymentIcon (+28 more)

### Community 3 - "admin/page.tsx"
Cohesion: 0.10
Nodes (33): AdminPayment, AdminPayments(), decide(), rejectPayment(), amountFormat, emptyFilters, fullDate, monthFormat (+25 more)

### Community 4 - "mobile-updates.ts"
Cohesion: 0.07
Nodes (31): appJson, configRaw, __dirname, __filename, mobileDir, outDir, repoRoot, runtimeVersion (+23 more)

### Community 5 - "apply.tsx"
Cohesion: 0.13
Nodes (33): ApplyScreen(), advance(), personalError(), showError(), submit(), backward, forward, funds (+25 more)

### Community 6 - "payments.tsx"
Cohesion: 0.10
Nodes (31): Figure(), Filter, filters, newDraft(), PaymentsScreen(), attachSlip(), changeDraft(), exportQueuedReceipt() (+23 more)

### Community 7 - "passbook.tsx"
Cohesion: 0.16
Nodes (30): DetailRow(), EntryDetails(), EntryIcon(), entryPresentation(), ExportButton(), Filter, filters, LedgerRow() (+22 more)

### Community 8 - "expo"
Cohesion: 0.06
Nodes (31): backgroundColor, foregroundImage, adaptiveIcon, blockedPermissions, package, permissions, predictiveBackGestureEnabled, projectId (+23 more)

### Community 9 - "returns.tsx"
Cohesion: 0.13
Nodes (23): creditAmount(), DistributionDetails(), DistributionRow(), Figure(), ReturnsScreen(), styles, FundIcon(), fundNames (+15 more)

### Community 10 - "package.json"
Cohesion: 0.12
Nodes (22): devDependencies, autoprefixer@^10.4.20, postcss@^8.5.2, prisma@^6.4.0, @types/bcryptjs@^2.4.6, @types/jsonwebtoken@^9.0.8, @types/node@^20.17.19, @types/react@^19.0.8 (+14 more)

### Community 11 - "dependencies"
Cohesion: 0.09
Nodes (21): dependencies, clsx@^2.1.1, framer-motion@^14.12.0, jsonwebtoken@^9.0.2, lucide-react@^0.475.0, @neon/config@^1.14.7, @neon/env@^2.1.10, next@^16.4.6 (+13 more)

### Community 12 - "overview.tsx"
Cohesion: 0.19
Nodes (16): amount(), BalanceDetail(), HomeAction(), money, OverviewScreen(), openInstallment(), openPayments(), statuses (+8 more)

### Community 13 - "আল-ইফাদা কো-অপারেটিভ সেভিংস (ACS)"
Cohesion: 0.10
Nodes (19): 1. Two-Fund Segregation, 2. The 40/60 Profit Distribution Formula, 3. Cooperative Operations, Admin Command Panel, Al-Ifada Co-operative Savings (ACS) Platform & API, Authentication, Authentication Strategy, 🏛️ Brand & Institutional Identity (+11 more)

### Community 14 - "Button"
Cohesion: 0.19
Nodes (11): AdminError(), ApplyPage(), registrationSteps, LoginPage(), MemberError(), Details, MemberProfile(), Button (+3 more)

### Community 15 - "AuthContext.tsx"
Cohesion: 0.20
Nodes (16): RootLayout(), changePassword(), submitNid(), AuthContext, AuthContextValue, AuthProvider(), bootstrap(), API_BASE_URL (+8 more)

### Community 16 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 17 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, expo-device@~58.0.5, expo-image@~58.0.18, expo-router@~58.0.32, expo-splash-screen@~58.0.14, expo-system-ui@~58.0.7, lucide-react-native@^1.80.0, react@19.3.0 (+10 more)

### Community 18 - "ref_react"
Cohesion: 0.19
Nodes (10): AdminNavigation(), closeMenus(), logout(), sections, getAdminSession, AdminLayout(), PortalSettingsPage(), bankFields (+2 more)

### Community 19 - "GEMINI.md - Core Project Intelligence & Execution Gate"
Cohesion: 0.12
Nodes (16): 1. Absolute Design Bans & All-Time Rules - STRICTLY ENFORCED, 1. Think Before Coding, 2. Simplicity First, 2. UI Slop - STRICTLY BANNED, 3. Copywriting Slop - STRICTLY BANNED, 3. Surgical Changes, 4. Code Comment Slop - STRICTLY BANNED, 4. Goal-Driven Execution (+8 more)

### Community 20 - "toBengaliNumerals"
Cohesion: 0.19
Nodes (12): AdminProfit(), execute(), taka, compactAmount, monthFormat, months, ProfitAnalytics(), ProfitChart() (+4 more)

### Community 21 - "CLAUDE.md - Core Project Intelligence & Execution Gate"
Cohesion: 0.13
Nodes (14): 1. Think Before Coding, 1. UI Slop - STRICTLY BANNED, 2. Copywriting Slop - STRICTLY BANNED, 2. Simplicity First, 3. Code Comment Slop - STRICTLY BANNED, 3. Surgical Changes, 4. Goal-Driven Execution, CLAUDE.md - Core Project Intelligence & Execution Gate (+6 more)

### Community 22 - "mobile/package.json"
Cohesion: 0.13
Nodes (14): expo-clipboard@~58.0.4, expo-font@~58.0.12, expo-linking@~58.0.17, expo-status-bar@~58.0.5, react-native-svg@15.16.0, main, name, private (+6 more)

### Community 23 - "slip/route.ts"
Cohesion: 0.22
Nodes (12): @aws-sdk/client-s3@^3.1177.0, @aws-sdk/client-s3, ALLOWED_TYPES, GET(), POST(), createS3Client(), deleteObject(), getS3Client() (+4 more)

### Community 24 - "qard-application.tsx"
Cohesion: 0.18
Nodes (12): amountFormat, banglaDigitsToAscii(), dateFormat, emptyForm, headings, QardApplication(), next(), update() (+4 more)

### Community 25 - "admin-profit-report.ts"
Cohesion: 0.32
Nodes (10): AdminPage(), GET(), getProfitReport(), startOfDhakaMonth(), zeroAmounts(), dhakaCalendar(), dhakaDate, ProfitAmounts (+2 more)

### Community 26 - "utils.ts"
Cohesion: 0.23
Nodes (9): Badge(), BadgeProps, Card(), CardProps, StatCard(), StatCardProps, BENGALI_NUMERALS, cn() (+1 more)

### Community 27 - "devDependencies"
Cohesion: 0.18
Nodes (11): { defineConfig }, expoConfig, devDependencies, eslint@^9.0.0, eslint-config-expo@~58.0.4, @types/react@~19.3.0, typescript@~6.0.3, @types/react (+3 more)

### Community 28 - "qard/page.tsx"
Cohesion: 0.21
Nodes (9): AdminQardPage(), monthKey, monthLabel, monthNumber(), QardQuery, amountFormat, dateFormat, QardApplication (+1 more)

### Community 29 - "DESIGN.md - Al-Ifada Co-operative Savings (ACS) Design System"
Cohesion: 0.18
Nodes (10): 1. Visual Direction & Archetype, 2. Color Palette (Extracted from Official Emblem), 3. Typography System (Authentic Bengali Heritage + Modern Latin Pairing), 4. Spacing, Borders & Radius, 5. Component Patterns, 6. Accessibility & Touch Guidelines (WCAG AA), A. The Digital Passbook (ডিজিটাল পাস-বই), B. Financial Summary Metric Cards (+2 more)

### Community 30 - "lucide-react"
Cohesion: 0.38
Nodes (7): framer-motion, lucide-react, HomePage(), SHARIAH_MODES, Footer(), Navbar(), formatBDT()

### Community 31 - "munafa.ts"
Cohesion: 0.28
Nodes (8): cycleTimestamp(), distributionChartEntries(), distributionYear(), monthFormat, percentageFormat, shortDateFormat, yearFormat, ProfitCreditItem

### Community 32 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, db:migrate-ids, db:push, db:seed, db:studio, dev, lint (+1 more)

### Community 33 - "passbook-export.ts"
Cohesion: 0.29
Nodes (5): expo-print@~58.0.9, expo-sharing@~58.0.23, PassbookExportAction, expo-print, expo-sharing

### Community 34 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, android, ios, lint, ota:publish, reset-project, start, web

### Community 35 - "mobile/tsconfig.json"
Cohesion: 0.25
Nodes (7): compilerOptions, paths, strict, extends, include, @/assets/*, expo/tsconfig.base

### Community 36 - "AGENTS.md - Core Project Intelligence & Execution Gate"
Cohesion: 0.29
Nodes (6): AGENTS.md - Core Project Intelligence & Execution Gate, 🏛️ LAYER 1: ANDREJ KARPATHY GUIDELINES (Think Before Coding), 🚫 LAYER 2: ANTI-SLOP FILTER (Active: 'During' Mode), 🎨 LAYER 3: UI/UX PRO MAX INTELLIGENCE, ⚡ LAYER 4: AGENTIC SKILLS (AAS) & MODULAR ROUTING, 📱 MOBILE OTA UPDATES (Self-Hosted, Zero-Cost)

### Community 37 - "mobile/AGENTS.md"
Cohesion: 0.29
Nodes (6): Building with EAS, Commands, Expo has changed — do not trust your training data, Navigation & Routing, Rules, Self-Hosted OTA Updates (Zero-Cost)

### Community 38 - "Welcome to your Expo app 👋"
Cohesion: 0.29
Nodes (6): Get a fresh project, Get started, Join the community, Learn more, Other setup steps, Welcome to your Expo app 👋

### Community 39 - "seed.js"
Cohesion: 0.29
Nodes (5): bcryptjs@^3.0.2, bcrypt, prisma, { PrismaClient }, bcryptjs

### Community 40 - "app/layout.tsx"
Cohesion: 0.29
Nodes (4): inter, kalpurush, metadata, shohidShafkatSamir

### Community 41 - "Member revamp preview check"
Cohesion: 0.33
Nodes (5): Craftsmanship, Hard gate, Liveliness, Member revamp preview check, Purpose gate

### Community 43 - "tailwindcss"
Cohesion: 0.50
Nodes (3): tailwindcss@^3.4.17, tailwindcss, config

## Knowledge Gaps
- **1 isolated node(s):** `expo/tsconfig.base`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 335 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `member-dashboard.tsx`, `admin/page.tsx`, `mobile-updates.ts`, `app/layout.tsx`, `package.json`, `dependencies`, `Button`, `ref_react`, `slip/route.ts`, `admin-profit-report.ts`, `qard/page.tsx`, `lucide-react`?**
  _High betweenness centrality (0.189) - this node is a cross-community bridge._
- **What connects `expo/tsconfig.base` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `next` be split into smaller, more focused modules?**
  _Cohesion score 0.07170143990596532 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `lucide-react` to `member-dashboard.tsx`, `admin/page.tsx`, `package.json`, `dependencies`, `Button`, `ref_react`, `toBengaliNumerals`, `qard-application.tsx`, `qard/page.tsx`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `member-dashboard.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06201923076923077 - nodes in this community are weakly interconnected._
- **Why does `react-native` connect `qard.tsx` to `apply.tsx`, `payments.tsx`, `passbook.tsx`, `returns.tsx`, `overview.tsx`, `AuthContext.tsx`, `dependencies`, `mobile/package.json`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Should `qard.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10204081632653061 - nodes in this community are weakly interconnected._