# Member revamp preview check

Scope: `member-revamp-options.html` and its exported screenshots. These are selection previews, not connected account screens.

Design read: `DESIGN.md` supplied the emerald and gold palette, Bengali typefaces, and cooperative account language. The existing member, application, payment, and login screens supplied the layout and field names. Dials: Editorial energy 2 / rhythm 7 / motion 1; Utility energy 3 / rhythm 5 / motion 1; Verdant energy 6 / rhythm 4 / motion 1.

## Hard gate

- R-02 PASS: No em dash in the preview source.
- R-03 PASS: Playwright found no document overflow at 375, 390, or 1440 pixels across all 12 theme and screen combinations.
- R-17 PASS: Account figures use visible missing value placeholders; the only calculation uses the project's documented ৳1,000 per share rule.
- R-18 PASS: No testimonials or invented people appear.
- R-23 PASS: The official emblem is reused, the initial avatar is a placeholder, and navigation mirrors existing account flows.
- R-24 PASS: Every preview navigation button switches to an existing preview screen.
- R-25 PASS: Checked muted, status, gold balance, and button text pairings; measured ratios range from 5.52:1 to 15.5:1.
- R-26 PASS: Theme, screen, navigation, step, share, payment, and login controls were clicked; preview submissions disclose that no data was sent.
- R-27 PASS: Account values and transactions visibly use placeholders. Loading and network errors do not apply to this local preview because it makes no requests.
- R-28 PASS: No FAQ appears.
- R-32 PASS: Native controls work with keyboard; Tab showed a visible focus ring and Enter opened the application preview.
- R-33 PASS: Preview behavior is authored in its HTML source.
- R-34 PASS: All three themes were rendered across all four screens.
- R-35 PASS: Chrome rendered desktop and phone screenshots; Playwright clicked every control type and reported no JavaScript errors.
- R-36 PASS: No security, compliance, or performance claims appear.
- R-37 PASS: Existing `DESIGN.md` provided the style direction before the preview was made.
- R-38 PASS: Member data is clearly marked as sample or missing, with no realistic invented account history.
- R-39 PASS: Controls are native and named; fields have visible labels; focus is visible; motion respects reduced motion; document has language, title, and main landmark.
- R-40 PASS: The emblem has fixed rendered dimensions and the preview loads no third-party scripts.
- R-41 PASS: No decorative labels appear above sections or headings; the status indicator communicates account state.
- R-42 PASS: No gradient text, border, or card background appears.
- R-43 PASS: Dashboard and form previews show only essential figures, actions, and fields.
- R-44 PASS: Application fields appear in steps and the payment form keeps one primary action.
- R-45 PASS: Reusable root color, type, and spacing variables are shared by all three themes; no section variables exist.
- R-46 PASS: No monospace font is used.

## Purpose gate

- R-01 PASS: No gradients or glow effects are used.
- R-04 PASS: The preview adds no generic icons.
- R-06 PASS: Existing Bengali brand fonts are reused with no extreme letter spacing.
- R-07 PASS: No decorative grid or background pattern appears.
- R-08 PASS: Buttons do not carry decorative arrows.
- R-09 PASS: Only the functional payment status marker appears; no section badges appear.
- R-10 PASS: No glass effect appears.
- R-12 PASS: Subtle shadows separate the Utility form and Verdant cards from their surfaces.
- R-13 PASS: No glow appears.
- R-14 PASS: Balance, payment, activity, and membership modules use different sizes according to priority.
- R-19 PASS: Only brief hover transitions appear; reduced motion disables them.
- R-22 PASS: No generic illustration appears.

## Liveliness

- Dials PASS: Energy, rhythm, and motion are stated above for each direction.
- Consistency PASS: Editorial uses open lines, Utility uses compact panels, and Verdant uses a dark canvas with light surfaces.
- Focal point PASS: The verified balance leads each dashboard; the active form step leads the application.
- Whitespace PASS: Spacing separates the financial summary, transactions, and form stages.
- Accent PASS: Brand emerald carries actions; gold identifies the Verdant balance and payment status.
- Identity PASS: The official emblem, Bengali heading face, and ledger-like lines repeat across directions.
- Design read PASS: Brand direction and existing screens were read before creation.

## Craftsmanship

- C-1 PASS: Each major visual choice follows the cooperative brand or supports account tasks.
- C-2 PASS: All preview controls have observable behavior.
- C-3 PASS: Every visible section represents account data or a real form step.
- C-4 PASS: All 12 combinations rendered without overflow or JavaScript errors at desktop and phone widths.
- C-5 PASS: The preview uses placeholders instead of invented member data.
- R-05 PASS: The page follows account tasks and varied content priority, not a generic marketing template.
- R-11 PASS: Panels use small or medium radii; Editorial uses square edges.
- R-15 PASS: Actions name the specific task.
- R-16 PASS: No marketing buzzwords appear.
- R-20 PASS: The Bengali cooperative language, emblem, and passbook references identify ACS.
- R-21 PASS: Verdant is an optional concept, not a forced dark default.
- R-29 PASS: The palette uses brand emerald, neutral surfaces, and one gold accent.
- R-30 PASS: No popular product layout was copied.
- R-31 PASS: Layout, typography, and palette choices are tied to member tasks and `DESIGN.md`.
