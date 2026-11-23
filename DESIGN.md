# DESIGN.md - Al-Ifada Co-operative Savings (ACS) Design System

> **Brand Truth**: Al-Ifada Co-operative Savings (আল - ইফাদা কো-অপারেটিভ সেভিংস) is an authentic, Shariah-grounded, service-oriented financial cooperative established in July 2026.
> **Official Motto**: **সঞ্চয় • সহযোগিতা • সমৃদ্ধি** (Savings • Cooperation • Prosperity)
> **Passbook Inscription**: *"সঞ্চয় আজ সমৃদ্ধ আগামীর জন্য"* (Saving today for a prosperous tomorrow)

---

## 1. Visual Direction & Archetype

- **Archetype**: Islamic Financial Prestige & Transparent Cooperative Ledger.
- **Tone**: Dignified, calm, authoritative, ethical, community-centric.
- **Anti-Slop Filter (Strict)**:
  - ❌ ZERO generic AI startup clichés: No purple/cyan gradient glow cards, no neon backdrop orbs, no floating isometric cubes.
  - ❌ ZERO fake metrics: No "10,000% ROI" or "⚡ AI-Powered" pill badges.
  - ❌ ZERO emoji as icons: Inline SVG icons only (Lucide React).
  - ❌ ZERO stock photo clichés: Real community representation, passbook textures, physical receipts.
  - ✅ Authentic financial craft: High-contrast typography, crisp border lines (`1px solid var(--acs-border-subtle)`), physical ledger aesthetic, authentic wax/rubber stamp verification badges.

---

## 2. Color Palette (Extracted from Official Emblem)

```css
:root {
  /* Brand Emerald Primary */
  --acs-emerald-950: #022312; /* Deepest forest green */
  --acs-emerald-900: #04381C; /* Outer emblem ring */
  --acs-emerald-800: #0A5C36; /* Core Primary Brand Emerald */
  --acs-emerald-700: #127947; /* Hover / Interactive Emerald */
  --acs-emerald-600: #1B975B; /* Leaf green accent */
  --acs-emerald-100: #D1E7DD; /* Soft badge tint */
  --acs-emerald-50:  #F2F9F5; /* Subtle tint background */

  /* Heritage Gold Secondary */
  --acs-gold-800: #735307; /* Dark gold for text on light */
  --acs-gold-700: #9B7310; /* Deep gold borders & ribbon outlines */
  --acs-gold-600: #C4981D; /* Metallic Gold Accent */
  --acs-gold-500: #E5B42C; /* Taka Coin Gold (৳) */
  --acs-gold-400: #F3CA4E; /* Ribbon highlight */
  --acs-gold-100: #FDF3D6; /* Gold badge tint */
  --acs-gold-50:  #FCF9EE; /* Cream gold accent surface */

  /* Neutral Surfaces & Ink */
  --acs-surface-paper: #FBFBF9; /* Warm ledger paper white */
  --acs-surface-card:  #FFFFFF; /* Pure card white */
  --acs-surface-muted: #F3F4F6; /* Muted background */
  --acs-border:        #E2E8F0; /* Hairline separator */
  --acs-border-gold:   #E5D399; /* Subtle gold-tinted border */
  --acs-text-heading:  #091E13; /* Very deep forest-black */
  --acs-text-body:     #1E293B; /* Slate 800 (High legibility) */
  --acs-text-muted:    #64748B; /* Slate 500 */

  /* Functional Status */
  --acs-success:       #0A5C36; /* Approved / Verified */
  --acs-warning:       #D97706; /* Due / Pending Verification */
  --acs-danger:        #DC2626; /* Rejected / Overdue */
}
```

---

## 3. Typography System (Authentic Bengali Heritage + Modern Latin Pairing)

ACS is built for Bangladeshi cooperative members and ethical partners. Typography harmonizes authentic Bengali script heritage with a high-performance modern English font so customer data, transaction hashes, member IDs, emails, and English names render crisply without awkward or distorted legacy glyphs.

- **English & Latin Font**: `Inter` (`var(--font-english)`)
  - Crisp, modern neo-grotesque sans-serif loaded via Next.js Font.
  - Automatically renders all Latin letters (A–Z, a–z), alphanumeric customer information, emails, phone numbers, and transaction IDs with perfect kerning and vertical proportion.
- **Bengali Heading Font**: `Shohid Shafkat Samir` (`var(--font-heading)`)
  - Dedicated institutional display font for all Bengali headings (`h1` through `h6`), banners, and prominent titles.
  - Dignified calligraphic structure with `unicode-range: U+0980-09FF, U+200C-200D, U+25CC`.
- **Bengali Body & Paragraph Font**: `Kalpurush` (`var(--font-body)`)
  - Smooth, highly legible glyph rendering for Bengali paragraphs, labels, buttons, navigation, and inputs.
  - Constrained via `unicode-range: U+0980-09FF, U+200C-200D, U+25CC` so English text seamlessly uses `Inter`.
- **Monospace Font Prohibition (R-46)**:
  - ❌ **NO MONOSPACE FONTS**: Monospaced fonts (`font-mono`, Courier, JetBrains Mono, etc.) are strictly prohibited across the entire project.
  - ✅ All financial figures, ledger tables, passbook codes, account numbers, and currency values ($$\text{৳}$$) are rendered using the clean institutional sans-serif stack (`Inter` for Latin/numerals, `Kalpurush` for Bengali script & currency mark).
- **Scale & Weights**:
  - `Display / Hero Title`: `36px - 72px` (Font weight 400 / Regular, Line height `1.38` via `--hero-h1-line-height` to prevent Bengali conjunct clipping)
  - `H2 / Section Title`: `28px - 36px` (Font weight 800 / ExtraBold, Line height `1.3` via `--heading-line-height`)
  - `H3 / Card Title`: `20px - 26px` (Font weight 800 / ExtraBold, Line height `1.35`)
  - `H4 / Subtitle`: `16px - 20px` (Font weight 600 / SemiBold)
  - `Body Text`: `15px - 17px` (Font weight 400 / Regular, Line height 1.6)
  - `Nav Links`: `16px` (`1rem`, Font weight 500)
  - `Small / Badge / Meta`: `12px - 13px` (Font weight 500)

---

## 4. Spacing, Borders & Radius

- **Radius Strategy**:
  - Cards: `8px` - `12px` (`rounded-lg` / `rounded-xl`).
  - Buttons: `8px` (`rounded-md` / `rounded-lg`).
  - Badges: `4px` or pill `9999px` strictly for status badges.
  - *No oversized bubbly 32px radius on every card.*
- **Elevation & Shadows**:
  - Default: Flat or `box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05)`.
  - Floating Card / Modal: `box-shadow: 0 4px 12px -2px rgba(10, 92, 54, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04)`.
  - Subtle gold accent glow reserved exclusively for verified digital signatures.

---

## 5. Component Patterns

### A. The Digital Passbook (ডিজিটাল পাস-বই)
- Styled as an authentic financial instrument:
  - Deep forest leatherette cover header with the official emblem and gold text *"সঞ্চয় আজ সমৃদ্ধ আগামীর জন্য"*.
  - Clean table with columns: `তারিখ` (Date), `বিবরণ / কিস্তি মাস` (Particulars), `জমা (৳)` (Deposit), `উত্তোলন (৳)` (Withdrawal), `জের / স্থিতি (৳)` (Balance), `অনুমোদনকারী` (Verified Signature Stamp).
  - Rubber stamp effect for verified transactions: Green circular badge with checkmark and timestamp.

### B. Financial Summary Metric Cards
- Large tabular numeral display with currency symbol `৳`.
- Trend indicator and sub-label explaining the rule (e.g., *"১টি শেয়ার = ১,০০০ টাকা/মাস"*).
- Progress bar for monthly collection period (**1st–10th calendar window**).

### C. Shariah Badges & Fund Indicators
- `ACS Savings Fund`: Clean Slate/Emerald badge: *"মূলধন সংরক্ষণ • ০% মুনাফা"*
- `ACS Investment Fund`: Gold/Emerald badge: *"ব্যবসায়িক অংশীদারিত্ব • ৬০% লভ্যাংশ বণ্টন"*
- `Qard al-Hasan`: Sand/Gold badge: *"সুদমুক্ত কর্জে হাসানা • প্রস্তুতিমূলক পর্যায়"*

---

## 6. Accessibility & Touch Guidelines (WCAG AA)

1. **Contrast Ratio**: Every text element meets minimum 4.5:1 contrast against its background.
   - Primary Emerald `#0A5C36` against White `#FFFFFF` delivers **6.5:1** contrast (Exceeds WCAG AA).
   - Deep Slate `#0F172A` delivers **15.2:1** contrast.
2. **Touch Targets**: Minimum **44 × 44px** on all clickable buttons, table actions, and form inputs.
3. **Keyboard Focus**: Visible focus rings with `outline: 2px solid var(--acs-gold-500)`.
4. **Motion**: All animations use `150ms - 250ms` transitions with full `@media (prefers-reduced-motion: reduce)` support.
