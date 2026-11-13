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

# 2. Initialize and seed SQLite database
npx prisma db push
node prisma/seed.js

# 3. Build production bundle (or run dev server)
npm run build
npm run start
# Server runs on http://localhost:3000
```

---

## 📱 Multi-Platform Architecture (Web + Upcoming Mobile App)

The backend is built **API-first** under `/api/v1` to ensure that both the Web application and the upcoming Mobile App (React Native / Expo) communicate with the exact same database, business logic, and authentication engine.

### Authentication Strategy
- **Web App**: Uses secure `HttpOnly` session cookies (`acs_auth_token`).
- **Mobile App**: Uses standard `Authorization: Bearer <JWT_TOKEN>` header (the login endpoint returns `{ success: true, token, user }`).

### REST API Endpoints (`/api/v1`)

#### Authentication
- `POST /api/v1/auth/login`: Authenticate with phone & password.
- `POST /api/v1/auth/logout`: Invalidate session.
- `POST /api/v1/auth/register`: Submit membership application.

#### Member Services
- `GET /api/v1/member/dashboard`: Member profile, active shares, installment status, Qard al-Hasan eligibility.
- `GET /api/v1/member/passbook`: Full cryptographically signed digital passbook records and running balances.
- `GET /api/v1/member/payments`: Member payment history.
- `POST /api/v1/member/payments`: Submit installment payment (bKash, Nagad, Rocket, Bank Transfer, or Cash) with TrxID.
- `GET /api/v1/member/returns`: Halal profit history and Return on Spent analytics.

#### Admin Command Panel
- `GET /api/v1/admin/metrics`: AUM, total members, collection rate, total business capital.
- `GET /api/v1/admin/payments/pending`: Queue of unverified member payments.
- `POST /api/v1/admin/payments/:id/verify`: Approve payment, issue signature hash, and credit member's passbook.
- `POST /api/v1/admin/payments/:id/reject`: Reject payment with reason.
- `POST /api/v1/admin/profits/execute`: Execute Shariah 40/60 profit distribution cycle across active investment shares.

---

## ⚖️ Shariah Economic Governance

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

*(Convenient one-click demo login buttons are also provided on the `/login` screen).*
