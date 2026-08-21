# RISExEureka! — Campus Pitching Competition Platform

Official pitching, registration, and event management platform for **RISExEureka! 2026** at **Narasaraopeta Engineering College (Autonomous)** in collaboration with **Eureka! IIT Bombay**.

---

## 🚀 System Architecture

* **Frontend**: React 19 + TypeScript + Vite with route-level code splitting (`React.lazy`).
* **Styling**: Vanilla CSS Design Tokens (Meta/Linear aesthetic inspired by `DOC/DESIGN.md`).
* **Animation & Canvas**: GSAP, Lenis Smooth Scroll (with `prefers-reduced-motion` compliance), and a 2D Vector Flow Canvas.
* **Authentication**: Firebase Authentication (Unlimited secure email confirmation & password resets).
* **Database & RLS**: PostgreSQL on Supabase with Row Level Security (RLS) and atomic transactional RPCs.
* **Hosting**: Vercel SPA deployment with strict security headers.

---

## 🛠️ Getting Started

### 1. Prerequisites
* Node.js >= 20.x
* npm >= 10.x

### 2. Environment Setup
Copy the sample environment configuration:
```bash
cp .env.example .env
```

Fill in your project credentials:
```env
# Supabase (Database & Storage)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key

# Firebase Authentication
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

### 3. Install Dependencies & Run Locally
```bash
npm install
npm run dev
```

---

## 🧪 Testing & Code Quality

```bash
# Run unit tests (Vitest)
npm run test

# Run Oxlint checks
npm run lint

# Build production bundle (TypeScript check & Vite Rollup)
npm run build
```

---

## 🔒 Security & Database Policies (Supabase Migrations)

All database migrations are located in `supabase/migrations/`:
1. `001_initial_schema.sql` — Core tables (`events`, `users`, `teams`, `team_members`, `startup_profiles`, `eureka_verifications`, `scores`, `pitch_slots`).
2. `002_rls_policies.sql` — Base Row Level Security (RLS) rules.
3. `003_seed_event.sql` — Initial event configuration seed.
4. `004_production_hardening.sql` — Sequence-safe ID generator (`RISE-EUR-XXXX`), atomic `submit_team_registration` RPC with row locking (`FOR UPDATE`), admin audit log (`admin_audit_log`), and hardened non-escalation RLS policies.

---

## 📋 Production Deployment Checklist

- [x] Environment variables configured on Vercel / hosting platform.
- [x] Supabase RLS enabled on all active tables.
- [x] Database sequence and atomic RPC function `submit_team_registration` migrated.
- [x] Zero protected-route data leaks (in-place 404 strategy active).
- [x] Concurrency-safe Registration ID assignment (`RISE-EUR-XXXX`).
- [x] Server-enforced deadline (`2026-08-20T23:59:59+05:30`) and NEC code (`NEC2685106`).
- [x] React Error Boundaries and production logging telemetry active.
- [x] Code-split chunks with dynamic XLSX export loading.
- [x] SEO tags, Open Graph preview, `robots.txt`, `sitemap.xml`, and security headers configured.
- [x] CI workflow passing on GitHub Actions.
