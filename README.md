# আল-ইফাদা কো-অপারেটিভ সেভিংস (ACS)
## Al-Ifada Co-operative Savings (ACS) Platform & API

An authentic, Shariah-compliant Islamic cooperative savings and halal investment platform designed with clean visual hierarchy, generous whitespace, and a unified API-first architecture for both the web interface and the upcoming mobile application.

---

## 🏛️ Brand & Institutional Identity

- **Official Title**: আল - ইফাদা কো-অপারেটিভ সেভিংস (এসিএস) / Al-Ifada Co-operative Savings (ACS)
- **Establishment Date**: 22 July 2026 (Formal Operations Start: 1 August 2026)
- **Institutional Motto**: সঞ্চয় • সহযোগিতা • সমৃদ্ধি *(Savings • Cooperation • Prosperity)*
- **Passbook Motto**: সঞ্চয় আজ সমৃদ্ধ আগামীর জন্য *(Saving today for a prosperous tomorrow)*
- **Color Tokens**:
  - Forest Emerald: `#0A5C36` (Primary)
  - Heritage Metallic Gold: `#C4981D` (Secondary)
  - Taka Coin Gold (৳): `#E5B42C` (Accent)
  - Paper Ledger: `#FBFBF9` (Background)

---

## 🚀 Quick Start

Use Node.js 24, npm, and PostgreSQL. The same runtime checks the Next.js backend and the Expo client.

```bash
npm ci
cp .env.example .env
# Set DATABASE_URL, DATABASE_URL_UNPOOLED and an environment-specific JWT_SECRET.
npm run db:migrate:deploy
npm run dev
```

The site runs at `http://localhost:3000`. For the mobile app, run `npm ci` and `npm start` in `mobile/`. Its local API configuration is in [mobile/.env.example](mobile/.env.example).

Run `npm run lint`, `npm run typecheck`, and `npm run build` before a release. See the [release runbook](docs/release.md) for existing databases, demo accounts, staff MFA, and mobile updates.

---

## 📱 Web and mobile architecture

The Next.js web app and Expo mobile app share the PostgreSQL database and business logic through `/api/v1`.

### Authentication Strategy
- **Web App**: Uses an `HttpOnly` session cookie (`acs_token`); the browser does not store the token in local storage.
- **Mobile App**: Stores its bearer session in Expo SecureStore on native devices. Staff use the web portal and an authenticator app.

### REST API Endpoints (`/api/v1`)

#### Authentication
- `POST /api/v1/auth/login`: Authenticate with phone & password.
- `POST /api/v1/auth/logout`: Revoke the current session and clear its web cookie.
- `POST /api/v1/auth/register`: Create a member account and sign in immediately. New accounts can view the dashboard with unverified ID status.

#### Member Services
- `GET /api/v1/member/dashboard`: Member profile, active shares, installment status, Qard al-Hasan eligibility.
- `PATCH /api/v1/member/profile`: Save the member's name and optional birth date while identity verification is pending.
- `POST /api/v1/member/profile/password`: Change a member password using the current password, then sign in again.
- `GET /api/v1/member/verification`: Office verification status and support contacts. Digital NID submission is disabled.
- `GET /api/v1/member/passbook`: Verified digital passbook records and running balances.
- `GET /api/v1/member/payments`: Member payment history.
- `POST /api/v1/member/payments`: Verified members submit payment method, installment month, amount, and transaction reference for admin review. Configured receiving details appear in the payment popup for active members.
- `GET /api/v1/member/returns`: Halal profit history and Return on Spent analytics.
- `GET /api/v1/member/withdrawals`: Withdrawal requests and payout status. A completed withdrawal has a member receipt.

#### Admin Command Panel
- `GET /api/v1/admin/metrics`: AUM, total members, collection rate, total business capital.
- `GET /api/v1/admin/payments/pending`: Queue of unverified member payments.
- `POST /api/v1/admin/payments/:id/verify`: Reconcile a payment against the receiving account statement and credit the member's passbook.
- `POST /api/v1/admin/payments/:id/reject`: Reject payment with reason.
- Profit distribution requires approval by a second admin before credits post. The cycle and member share snapshot are kept with the distribution.

---

## ⚖️ Shariah Economic Governance

Member numbers use `ACS` + application year + four-digit sequence, for example `ACS20260001`. Passbook numbers are digit-only, zero-padded strings such as `0001`.

Registration creates the account and signs the member in immediately. New members start with `PENDING` identity verification. They can view the portal and edit their name and birth date under Profile. `ACTIVE` members have read-only name and birth date fields and can submit deposit references. Password changes remain available in both states.

Members can follow office verification status from their profile. Staff record the outcome of the approved office process without storing NID data in the app. Staff activation is disabled until `ACS_ASSISTED_VERIFICATION_ENABLED=true` is configured.

### 1. Two-Fund Segregation
- **ACS Savings Fund (সেভিংস ফান্ড)**: Pure capital preservation (Amanah). 0% interest, 0% profit, maximum 7 working days withdrawal guarantee.
- **ACS Investment Fund (ইনভেস্টমেন্ট ফান্ড)**: Real-economy trade participation (Mudaraba & Musharaka).

### 2. The 40/60 Profit Distribution Formula
When net gross profit is realized from commercial trading ventures:
- **40%** is deducted for the ACS Development Reserve & Management Committee.
- **60%** is pooled and distributed pro-rata to all active investment shareholders based on share volume.

### 3. Cooperative Operations
- **Installment Payment Window**: 1st to 10th of each calendar month.
- **Monthly Commitment**: ৳ ১,০০০ per share (1 to 20 shares per member).
- **Passbook Issuance Fee**: ৳ ১০০ per share (one-time non-refundable).
- **Qard al-Hasan (Interest-Free Loan)**: Up to 50% of savings balance for emergencies upon 12 months active seniority.

---

## Portal settings

Active admins configure receiving accounts, the displayed installment window, and Qard options at `/admin/settings`. A second active admin approves changes to receiving accounts. Existing accounts are preserved during migration and an unconfigured method has no transfer instructions.

Payment brand assets are sourced from [bKash on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:BKash_Logo_(bangla).svg), [Nagad on Logo.wine](https://www.logo.wine/logo/Nagad), and [Rocket on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Rocket_mobile_banking_logo.svg).


## Qard applications

Qard applications are closed by default. When creating the first settings record, `ACS_QARD_APPLICATIONS_OPEN=true` opens applications. After that, admins control whether applications are open through the settings page.

- `ACS_QARD_REPAYMENT_MONTHS` initializes the default choices of 1, 6, and 12 months. Use a comma-separated list.
- `ACS_QARD_REASONS` initializes the list of reasons. Separate Bengali labels with `|`.
- `ACS_QARD_OFFICE_DOCUMENTS` initializes the office checklist. Separate Bengali items with `|`. Documents are brought to the office.

Active savings members with 12 completed months can request up to 50% of their current savings balance. Submitting the form records an application. Active admins can review the submissions at `/admin/qard`, with decisions handled through the office.
