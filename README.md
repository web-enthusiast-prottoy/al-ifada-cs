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

### Prerequisites
- Node.js 18+ (tested on Node.js 20+)
- npm or pnpm

### Setup & Run
```bash
# 1. Install dependencies
npm install

# 2. Initialize a fresh local SQLite database
npx prisma db push
node prisma/seed.js

# 3. Build production bundle (or run dev server)
npm run build
npm run start
# Server runs on http://localhost:3000
```

For an existing database, skip the seed command and run `npm run db:migrate-ids` once to convert legacy member and passbook numbers without deleting records.

---

## 📱 Multi-Platform Architecture (Web + Upcoming Mobile App)

The backend is built **API-first** under `/api/v1` to ensure that both the Web application and the upcoming Mobile App (React Native / Expo) communicate with the exact same database, business logic, and authentication engine.

### Authentication Strategy
- **Web App**: Uses an `HttpOnly` session cookie (`acs_token`); the browser does not store the token in local storage.
- **Mobile App**: Uses standard `Authorization: Bearer <JWT_TOKEN>` header (the login endpoint returns `{ success: true, token, user }`).

### REST API Endpoints (`/api/v1`)

#### Authentication
- `POST /api/v1/auth/login`: Authenticate with phone & password.
- `POST /api/v1/auth/logout`: Clear the web session cookie.
- `POST /api/v1/auth/register`: Create a member account and sign in immediately. New accounts can view the dashboard with unverified ID status.

#### Member Services
- `GET /api/v1/member/dashboard`: Member profile, active shares, installment status, Qard al-Hasan eligibility.
- `POST /api/v1/member/nid`: Accepts NID number and date of birth for an official verification check. Returns 503 without changing account status until an Election Commission-approved integration is connected.
- `GET /api/v1/member/passbook`: Verified digital passbook records and running balances.
- `GET /api/v1/member/payments`: Member payment history.
- `POST /api/v1/member/payments`: Verified members submit payment method, installment month, amount, and transaction reference for admin review. Configured receiving details appear in the payment popup for active members.
- `GET /api/v1/member/returns`: Halal profit history and Return on Spent analytics.

#### Admin Command Panel
- `GET /api/v1/admin/metrics`: AUM, total members, collection rate, total business capital.
- `GET /api/v1/admin/payments/pending`: Queue of unverified member payments.
- `POST /api/v1/admin/payments/:id/verify`: Approve payment, issue signature hash, and credit member's passbook.
- `POST /api/v1/admin/payments/:id/reject`: Reject payment with reason.
- `POST /api/v1/admin/profits/execute`: Execute Shariah 40/60 profit distribution cycle across active investment shares.

---

## ⚖️ Shariah Economic Governance

Member numbers use `ACS` + application year + four-digit sequence, for example `ACS20260001`. Passbook numbers are digit-only, zero-padded strings such as `0001`.

New registrations have `PENDING` status for NID verification, but can view their dashboard immediately. `ACTIVE` members can submit deposit references. The old manual member-approval endpoint has been removed. ACS must obtain authorized NID verification access and its provider documentation before the NID endpoint can check an identity and activate a new member. Never treat a submitted NID number alone as a verified identity.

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

## 🔑 Test Credentials

| Role | Phone | Password | Portal |
| :--- | :--- | :--- | :--- |
| **Admin / Chairman** | `01700000000` | `admin123` | `/admin` |
| **Investment Member (3 Shares)** | `01811111111` | `member123` | `/member` |
| **Savings Member (1 Share)** | `01922222222` | `member123` | `/member` |

These seeded credentials are for local testing only; the login screen does not display them.


## Payment receiving details

Configure the cooperative’s official accounts using server-side deployment variables.

| Method | Variables |
| --- | --- |
| bKash | `ACS_BKASH_NUMBER` |
| Nagad | `ACS_NAGAD_NUMBER` |
| Rocket | `ACS_ROCKET_NUMBER` |
| Bank transfer | `ACS_BANK_NAME`, `ACS_BANK_ACCOUNT_NAME`, and `ACS_BANK_ACCOUNT_NUMBER` |
| Optional bank details | `ACS_BANK_BRANCH` and `ACS_BANK_ROUTING_NUMBER` |

The authenticated Payments endpoint includes account details for active members. If a method is unconfigured, the popup directs members to the cooperative and still accepts details for transfers already made.

Payment brand assets are sourced from [bKash on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:BKash_Logo_(bangla).svg), [Nagad on Logo.wine](https://www.logo.wine/logo/Nagad), and [Rocket on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Rocket_mobile_banking_logo.svg).


## Qard applications

Qard applications are closed by default. Before opening applications, apply the additive Qard schema to the deployment database using the existing `npm run db:push` command, then set `ACS_QARD_APPLICATIONS_OPEN=true` in that deployment.

- `ACS_QARD_REPAYMENT_MONTHS` overrides the default choices of 1, 6, and 12 months. Use a comma-separated list.
- `ACS_QARD_REASONS` overrides the default reasons of medical expenses, education expenses, family emergencies, and other. Separate Bengali labels with `|`.
- `ACS_QARD_OFFICE_DOCUMENTS` overrides the office checklist. Separate Bengali items with `|`. Documents are brought to the office.

Active savings members with 12 completed months can request up to 50% of their current savings balance. Submitting the form records an application. Active admins can review the submissions at `/admin/qard`, with decisions handled through the office.
