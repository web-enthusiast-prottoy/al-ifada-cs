# Graph Report - ACS  (2026-11-27)

## Corpus Check
- 163 files · ~79,697 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 65 file(s) not represented in the graph (top: (none) 49, .ttf 10, .hbc 2)
- WARNING: 65 of 285 files seen (23%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1027 nodes · 2620 edges · 74 communities (50 shown, 24 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a78f12e3`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- getAuthenticatedUser
- member-dashboard.tsx
- profile-photo.tsx
- admin/page.tsx
- mobile-updates.ts
- apply.tsx
- payments.tsx
- home-services.tsx
- expo
- payment-receipt.tsx
- package.json
- dependencies
- qard.tsx
- আল-ইফাদা কো-অপারেটিভ সেভিংস (ACS)
- Input
- AuthContext.tsx
- compilerOptions
- dependencies
- getAdminSession
- GEMINI.md - Core Project Intelligence & Execution Gate
- toBengaliNumerals
- CLAUDE.md - Core Project Intelligence & Execution Gate
- mobile/package.json
- slip/route.ts
- qard-application.tsx
- copilot-instructions.md
- utils.ts
- devDependencies
- AppText
- DESIGN.md - Al-Ifada Co-operative Savings (ACS) Design System
- qard/route.ts
- passbook.tsx
- scripts
- notifications.tsx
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
- member-skeleton.tsx
- member-notifications.ts
- expo-constants@~58.0.16
- auth.ts
- expo-symbols@~58.0.5
- member/page.tsx
- prisma
- @neon/config
- expo-web-browser@~58.1.0
- metrics/route.ts
- qard/page.tsx
- react-dom@19.3.0
- expo-file-system
- expo-font
- expo-image
- expo-image-manipulator
- expo-glass-effect@~58.0.5
- expo-system-ui@~58.0.7
- react-native-svg@15.16.0
- react-native-web@~0.21.4
- expo-linking@~58.0.17
- clsx
- jsonwebtoken
- expo-updates
- react@19.3.0
- react-native-gesture-handler@~3.3.0
- @neon/env@^2.1.10

## God Nodes (most connected - your core abstractions)
1. `AppText()` - 68 edges
2. `getAuthenticatedUser()` - 55 edges
3. `next` - 55 edges
4. `AcsText()` - 41 edges
5. `Button` - 32 edges
6. `MemberDashboard()` - 29 edges
7. `AcsAlert()` - 29 edges
8. `prisma` - 29 edges
9. `PaymentsScreen()` - 28 edges
10. `toBengaliNumerals()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `POST()` --calls--> `getAuthenticatedUser()`  [EXTRACTED]
  src/app/api/v1/member/payments/route.ts → src/lib/auth.ts
- `MemberDashboard()` --calls--> `update()`  [EXTRACTED]
  src/app/member/member-dashboard.tsx → src/app/member/qard-application.tsx
- `getSubmissionId()` --calls--> `generateUuidV4()`  [EXTRACTED]
  mobile/src/components/home-services.tsx → mobile/src/lib/submission-id.ts
- `AdminError()` --calls--> `Button`  [EXTRACTED]
  src/app/admin/error.tsx → src/components/ui/Button.tsx
- `ApplyScreen()` --calls--> `AppText()`  [EXTRACTED]
  mobile/src/app/(auth)/apply.tsx → mobile/src/components/app-text.tsx

## Import Cycles
- None detected.

## Communities (74 total, 24 thin omitted)

### Community 0 - "getAuthenticatedUser"
Cohesion: 0.14
Nodes (15): POST(), POST(), POST(), GET(), GET(), POST(), POST(), POST() (+7 more)

### Community 1 - "member-dashboard.tsx"
Cohesion: 0.10
Nodes (29): EmptyPanel(), ErrorPanel(), formatInstallmentMonth(), formatMemberAmount(), formatMemberDate(), Member, MemberDashboard(), MemberTransaction (+21 more)

### Community 2 - "profile-photo.tsx"
Cohesion: 0.12
Nodes (25): styles, homeIcon, passbookIcon, paymentIcon, profileIcon, ReturnsIcon(), styles, TabIconProps (+17 more)

### Community 3 - "admin/page.tsx"
Cohesion: 0.08
Nodes (42): AdminPayment, AdminPayments(), decide(), rejectPayment(), amountFormat, emptyFilters, fullDate, monthFormat (+34 more)

### Community 4 - "mobile-updates.ts"
Cohesion: 0.07
Nodes (31): appJson, configRaw, __dirname, __filename, mobileDir, outDir, repoRoot, runtimeVersion (+23 more)

### Community 5 - "apply.tsx"
Cohesion: 0.11
Nodes (37): ApplyScreen(), advance(), personalError(), showError(), submit(), backward, forward, funds (+29 more)

### Community 6 - "payments.tsx"
Cohesion: 0.12
Nodes (31): Figure(), Filter, filters, newDraft(), PaymentsScreen(), attachSlip(), changeDraft(), ReceiptDetails() (+23 more)

### Community 7 - "home-services.tsx"
Cohesion: 0.15
Nodes (21): QardScreen(), submitApplication(), styles, Help(), officeEmail, officePhone, ServiceSheet, styles (+13 more)

### Community 8 - "expo"
Cohesion: 0.06
Nodes (31): backgroundColor, foregroundImage, adaptiveIcon, blockedPermissions, package, permissions, predictiveBackGestureEnabled, projectId (+23 more)

### Community 9 - "payment-receipt.tsx"
Cohesion: 0.22
Nodes (6): html-to-image@1.11.13, html-to-image, closeMemberDialog(), PaymentReceipt(), download(), PaymentReceiptData

### Community 10 - "package.json"
Cohesion: 0.12
Nodes (22): devDependencies, autoprefixer@^10.4.20, postcss@^8.5.2, prisma@^6.4.0, @types/bcryptjs@^2.4.6, @types/jsonwebtoken@^9.0.8, @types/node@^20.17.19, @types/react@^19.0.8 (+14 more)

### Community 11 - "dependencies"
Cohesion: 0.11
Nodes (19): dependencies, @aws-sdk/client-s3@^3.1177.0, @aws-sdk/s3-request-presigner@^3.1177.0, framer-motion@^14.12.0, lucide-react@^0.475.0, next@^16.4.6, pdf-lib@1.17.1, @prisma/client@^6.4.0 (+11 more)

### Community 12 - "qard.tsx"
Cohesion: 0.15
Nodes (19): amount(), BalanceDetail(), HomeAction(), money, OverviewScreen(), openInstallment(), openPayments(), statuses (+11 more)

### Community 13 - "আল-ইফাদা কো-অপারেটিভ সেভিংস (ACS)"
Cohesion: 0.10
Nodes (19): 1. Two-Fund Segregation, 2. The 40/60 Profit Distribution Formula, 3. Cooperative Operations, Admin Command Panel, Al-Ifada Co-operative Savings (ACS) Platform & API, Authentication, Authentication Strategy, 🏛️ Brand & Institutional Identity (+11 more)

### Community 14 - "Input"
Cohesion: 0.14
Nodes (21): framer-motion, lucide-react, bankFields, mobileFields, SettingsForm(), ApplyPage(), registrationSteps, LoginPage() (+13 more)

### Community 15 - "AuthContext.tsx"
Cohesion: 0.18
Nodes (18): Index(), RootLayout(), changePassword(), StartupScreen(), AuthContext, AuthContextValue, AuthProvider(), bootstrap() (+10 more)

### Community 16 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 17 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, expo-image-picker@~58.0.10, expo-print@~58.0.9, expo-router@~58.0.32, expo-sharing@~58.0.23, expo-splash-screen@~58.0.14, expo-status-bar@~58.0.5, lucide-react-native@^1.80.0 (+9 more)

### Community 18 - "getAdminSession"
Cohesion: 0.13
Nodes (16): nextConfig, next, AdminNavigation(), closeMenus(), logout(), sections, getAdminSession, AdminLayout() (+8 more)

### Community 19 - "GEMINI.md - Core Project Intelligence & Execution Gate"
Cohesion: 0.11
Nodes (17): 1. Absolute Design Bans & All-Time Rules - STRICTLY ENFORCED, 1. Think Before Coding, 2. Simplicity First, 2. UI Slop - STRICTLY BANNED, 3. Copywriting Slop - STRICTLY BANNED, 3. Surgical Changes, 4. Code Comment Slop - STRICTLY BANNED, 4. Goal-Driven Execution (+9 more)

### Community 20 - "toBengaliNumerals"
Cohesion: 0.17
Nodes (14): AdminProfit(), execute(), taka, compactAmount, monthFormat, months, ProfitAnalytics(), ProfitChart() (+6 more)

### Community 21 - "CLAUDE.md - Core Project Intelligence & Execution Gate"
Cohesion: 0.12
Nodes (15): 1. Think Before Coding, 1. UI Slop - STRICTLY BANNED, 2. Copywriting Slop - STRICTLY BANNED, 2. Simplicity First, 3. Code Comment Slop - STRICTLY BANNED, 3. Surgical Changes, 4. Goal-Driven Execution, CLAUDE.md - Core Project Intelligence & Execution Gate (+7 more)

### Community 22 - "mobile/package.json"
Cohesion: 0.13
Nodes (14): expo-clipboard@~58.0.4, expo-device@~58.0.5, expo-secure-store@~58.0.3, @expo/ui@~58.0.29, react-native-worklets@0.13.0, main, name, private (+6 more)

### Community 23 - "slip/route.ts"
Cohesion: 0.24
Nodes (16): ALLOWED_TYPES, GET(), POST(), DELETE(), GET(), json(), POST(), withPhoto() (+8 more)

### Community 24 - "qard-application.tsx"
Cohesion: 0.18
Nodes (12): amountFormat, banglaDigitsToAscii(), dateFormat, emptyForm, headings, QardApplication(), next(), update() (+4 more)

### Community 26 - "utils.ts"
Cohesion: 0.16
Nodes (12): amountFormat, dateFormat, decisionLabels, QardApplication, Badge(), BadgeProps, Card(), CardProps (+4 more)

### Community 27 - "devDependencies"
Cohesion: 0.18
Nodes (11): { defineConfig }, expoConfig, devDependencies, eslint@^9.0.0, eslint-config-expo@~58.0.4, @types/react@~19.3.0, typescript@~6.0.3, @types/react (+3 more)

### Community 28 - "AppText"
Cohesion: 0.32
Nodes (10): ActionRow(), ActiveSheet, CardMeta(), Detail(), ProfileScreen(), styles, AppText(), MemberSheet() (+2 more)

### Community 29 - "DESIGN.md - Al-Ifada Co-operative Savings (ACS) Design System"
Cohesion: 0.18
Nodes (10): 1. Visual Direction & Archetype, 2. Color Palette (Extracted from Official Emblem), 3. Typography System (Authentic Bengali Heritage + Modern Latin Pairing), 4. Spacing, Borders & Radius, 5. Component Patterns, 6. Accessibility & Touch Guidelines (WCAG AA), A. The Digital Passbook (ডিজিটাল পাস-বই), B. Financial Summary Metric Cards (+2 more)

### Community 30 - "qard/route.ts"
Cohesion: 0.30
Nodes (10): PATCH(), failure(), GET(), POST(), privateHeaders, qardApplicationSummary, dhakaCalendar, qardEligibility() (+2 more)

### Community 31 - "passbook.tsx"
Cohesion: 0.07
Nodes (60): DetailRow(), EntryDetails(), EntryIcon(), entryPresentation(), ExportButton(), Filter, filters, LedgerRow() (+52 more)

### Community 32 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, db:migrate-ids, db:push, db:seed, db:studio, dev, lint (+1 more)

### Community 33 - "notifications.tsx"
Cohesion: 0.16
Nodes (15): calendar, dateLabel(), Feed, Filter, filters, fullDate, icons, NotificationFeed() (+7 more)

### Community 34 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, android, ios, lint, ota:publish, reset-project, start, web

### Community 35 - "mobile/tsconfig.json"
Cohesion: 0.25
Nodes (7): compilerOptions, paths, strict, extends, include, @/assets/*, expo/tsconfig.base

### Community 36 - "AGENTS.md - Core Project Intelligence & Execution Gate"
Cohesion: 0.25
Nodes (7): AGENTS.md - Core Project Intelligence & Execution Gate, graphify, 🏛️ LAYER 1: ANDREJ KARPATHY GUIDELINES (Think Before Coding), 🚫 LAYER 2: ANTI-SLOP FILTER (Active: 'During' Mode), 🎨 LAYER 3: UI/UX PRO MAX INTELLIGENCE, ⚡ LAYER 4: AGENTIC SKILLS (AAS) & MODULAR ROUTING, 📱 MOBILE OTA UPDATES (Self-Hosted, Zero-Cost)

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

### Community 44 - "expo"
Cohesion: 0.40
Nodes (3): expo@~58.0.26, { AndroidConfig, withAndroidStyles }, expo

### Community 46 - "member-skeleton.tsx"
Cohesion: 0.24
Nodes (13): MemberLoading(), MemberLoadingForView(), MemberLoadingShell(), MemberNavigation(), memberViews, ProfileAvatar(), Bar(), MemberFormSkeleton() (+5 more)

### Community 47 - "member-notifications.ts"
Cohesion: 0.26
Nodes (15): GET(), getMember(), parseDate(), PATCH(), response(), countUnread(), FeedRow, listNotifications() (+7 more)

### Community 49 - "auth.ts"
Cohesion: 0.29
Nodes (10): POST(), POST(), POST(), comparePassword(), hashPassword(), JWTPayload, jwtSecret(), signToken() (+2 more)

### Community 51 - "member/page.tsx"
Cohesion: 0.22
Nodes (12): GET(), GET(), GET(), PaymentStatus, initialRead(), MemberPage(), getMemberMetrics(), getMemberPassbook() (+4 more)

### Community 52 - "prisma"
Cohesion: 0.38
Nodes (6): PortalSettingsPage(), GET(), POST(), getMemberPayments(), getPortalSettings(), prisma

### Community 55 - "metrics/route.ts"
Cohesion: 0.60
Nodes (3): GET(), getAdminMetrics(), monthFormat

### Community 56 - "qard/page.tsx"
Cohesion: 0.16
Nodes (9): prisma, { PrismaClient }, @prisma/client, AdminQardPage(), monthKey, monthLabel, monthNumber(), QardQuery (+1 more)

## Knowledge Gaps
- **1 isolated node(s):** `expo/tsconfig.base`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 374 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **24 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `getAdminSession` to `getAuthenticatedUser`, `member-dashboard.tsx`, `admin/page.tsx`, `mobile-updates.ts`, `payment-receipt.tsx`, `package.json`, `dependencies`, `Input`, `slip/route.ts`, `utils.ts`, `qard/route.ts`, `app/layout.tsx`, `member-skeleton.tsx`, `member-notifications.ts`, `auth.ts`, `member/page.tsx`, `prisma`, `metrics/route.ts`, `qard/page.tsx`?**
  _High betweenness centrality (0.193) - this node is a cross-community bridge._
- **What connects `expo/tsconfig.base` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `getAuthenticatedUser` be split into smaller, more focused modules?**
  _Cohesion score 0.13846153846153847 - nodes in this community are weakly interconnected._
- **Why does `getAuthenticatedUser()` connect `getAuthenticatedUser` to `admin/page.tsx`, `member-notifications.ts`, `auth.ts`, `getAdminSession`, `member/page.tsx`, `prisma`, `slip/route.ts`, `metrics/route.ts`, `qard/route.ts`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `member-dashboard.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0962566844919786 - nodes in this community are weakly interconnected._
- **Why does `react-native` connect `profile-photo.tsx` to `notifications.tsx`, `apply.tsx`, `payments.tsx`, `home-services.tsx`, `qard.tsx`, `AuthContext.tsx`, `dependencies`, `mobile/package.json`, `AppText`, `passbook.tsx`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `profile-photo.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12380952380952381 - nodes in this community are weakly interconnected._