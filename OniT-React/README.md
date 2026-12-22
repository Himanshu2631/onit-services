# OniT Services — Interactive Multi-Role Frontend Prototype

A frontend-only service marketplace and operations prototype built with **React 19**, **Vite 7**, **Tailwind CSS v4**, **React Router v7**, **Lucide React**, **Recharts**, **Motion**, and **qrcode.react**.

All users, bookings, tickets, invoices, warranties, spare parts, technician records, earnings, and OTP codes in this prototype are **fictional demonstration data** persisted locally in `localStorage`.

---

## Tech Stack

- React 19 + React Router DOM 7 (`BrowserRouter` with route-level code splitting)
- Vite 7
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Lucide React icons
- Recharts (lazy-loaded shared chart chunk across B2B / OEM / Provider portals)
- `qrcode.react` (configurable hero QR booking link)
- Node.js built-in test runner (`node --test`) + Playwright Chromium QA script support

---

## Local Setup & Commands

Requires **Node.js 22.12+ or 24+**.

```sh
npm ci
npm run dev      # Start local Vite dev server
npm test         # Run automated unit & regression tests
npm run build    # Build production bundle into dist/
npm run preview  # Serve dist/ locally for production QA
```

On Windows PowerShell, use `npm.cmd` if script execution policies block `npm.ps1`.

---

## Demo Account Access

Open `/login` to select any of the four interactive demonstration roles. Every portal provides **one-click demo access** with no real credentials or SMS required.

| Role | Route | Demo Login Details |
| --- | --- | --- |
| Customer | `/login/customer` | Priya Nair (`9810010011`) · Simulated Login OTP: `123456` |
| Corporate Client | `/login/client` | Northgate Workspace Pvt. Ltd. (`facilities@northgate.demo.example` / `Demo@1234`) |
| OEM / Manufacturer | `/login/oem` | Breezeline Appliances (`service@breezeline.demo.example` / `Demo@1234`) |
| Service Provider | `/login/provider` | Arjun Mehta (`9840040001`) · Login OTP: `123456` · Job Completion OTP: `482910` |

Inside the **Service Provider** portal, use **Switch demo tech** to toggle among fictional technicians (`prov-401` through `prov-407`) and verify cross-role assignment synchronization.

---

## Key User Journeys

1. **Discovery & Unified Booking**: Search using English, Hinglish, or Hindi terms (e.g. `"AC cooling nahi kar raha"`), check coverage for PINs `201014` (Indirapuram), `201309` (Noida Sector 62), or `201010` (Vaishali), pick an eligible technician, and complete the 4-step unified booking wizard across all 9 service categories.
2. **Connected 4-Role Workflow**: Bookings created by customers, corporate clients, or OEMs live inside the single shared `state.jobs` store. Accepting, starting, and completing a job as the assigned provider (using demo OTP `482910`) updates customer tracking/reviews, corporate KPIs, OEM turnaround timing (TAT), and provider earnings exactly once.
3. **Corporate Bulk CSV Booking**: Download the sample CSV or click **Try sample data** on `/client/bulk-booking` to validate through the local RFC-4180 parser before confirming batch creation.
4. **OEM Warranty & TAT Monitoring**: Canonical warranty classification reconciles Overview, Warranty Management, and MIS Reports; TAT monitoring freezes completed ticket timings and sorts actionable overdue/at-risk tickets first.
5. **OniT Assist**: Floating local assistant on public and customer routes supporting 14 intents, multi-turn context (`plumber` → `201014`), explicit confirmation cards before cancel/reschedule/complaint mutations, and live status revalidation.

---

## Local NLP Approach (OniT Assist & Smart Search)

A local TF-IDF nearest-neighbour classifier (`src/utils/classifier.js`) matches user queries against synthetic English, Hinglish, and Hindi examples, paired with deterministic regex rules (`src/utils/assistantIntents.js`) for intent detection, spelling normalization, PIN codes, booking IDs, and repeat-issue detection.

- Runs **100% locally in the browser**.
- **No external AI/LLM APIs**, credentials, or data transmission.
- Never displays fabricated confidence percentages or automatic appliance diagnoses.

---

## Local Storage & Demo Reset

- Active state persists under `onit.platform.v2` (with automatic idempotent migration from legacy `onit.concept.v1` and versioned seed backfills that preserve user-created records).
- Use **Reset demo** in the footer dialog to restore the full curated dataset (`DEMO_SEED_VERSION = 4`).
- No raw chat transcripts, real passwords, or image base64 uploads are stored in `localStorage`.

---

## Deployment Configuration

- `vite.config.js` uses `base: '/'` for compatibility with `BrowserRouter` nested routes.
- `vercel.json` and `public/_redirects` configure SPA fallback routing to `/index.html` for direct navigation and refreshes on routes like `/customer/bookings`, `/client/tickets`, `/oem/tat`, `/provider/jobs`, `/login/customer`, `/about`, and `/reviews`.
- **Homepage QR booking URL (`VITE_BOOKING_URL`)**: Copy `.env.example` to `.env.production.local` (or set `VITE_BOOKING_URL` in your hosting platform environment variables) before building for production.
  - Set it to the complete approved **HTTPS** booking URL pointing directly to `/services` (for example, `https://<approved-domain>/services`).
  - Production validation rejects non-HTTPS URLs, `localhost`, `127.0.0.1`, `0.0.0.0`, `::1`, and `.local` hosts so an unreachable destination is never encoded into the QR.
  - When `VITE_BOOKING_URL` is unset or invalid, the homepage displays an honest **QR unavailable** placeholder instead of generating a misleading QR code.
  - For local testing on a phone, you may explicitly set `VITE_BOOKING_URL` in `.env.local` to a reachable test URL (do not commit `.env.local`).
  - The QR uses `qrcode.react` (`QRCodeSVG`) with black modules on a white background, error correction level `M`, and a 4-module quiet zone (`marginSize={4}`).

---

## Scope & Future Backend Roadmap

This application is a frontend prototype. Production rollout would require:
- Server-side authentication, RBAC/authorization, and real SMS/email OTP delivery
- Persistent database storage and multi-user real-time synchronization
- Real payment gateway, settlement ledger, and verified GST invoicing
- Cloud object storage for job evidence photos and partner KYC verification
- Approved official video assets (`VLOG_ITEMS` in `src/data/company.js`)
- Optional backend NLP/escalation queues for OniT Assist
