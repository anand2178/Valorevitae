# VALOREVITAE — Luxury Menswear & Womenswear Storefront

E-commerce storefront built with **Vite**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Firebase (Auth + Firestore Lite + App Check)**, deployed on **Vercel** at `https://valorevitae.vercel.app`.

## Prerequisites

- Node.js 20+
- npm 10+
- A Firebase project with Authentication (Google / Email & Password) and Cloud Firestore enabled

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in values as needed (never commit `.env.local` or secret keys):
   ```bash
   cp .env.example .env.local
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Build and pre-render static SEO pages (home + `/products/<slug>/index.html`):
   ```bash
   npm run build
   ```
5. Type-check and lint Firestore security rules:
   ```bash
   npm run lint
   npx eslint firestore.rules
   ```

## Environment Variables

| Variable | Scope | Purpose |
| --- | --- | --- |
| `APP_URL` | Public / Deploy | Canonical storefront URL (`https://valorevitae.vercel.app`). |
| `VITE_FIREBASE_APP_CHECK_SITE_KEY` | Public (browser) | reCAPTCHA v3 site key from Firebase Console → App Check to protect newsletter, contact form, and reviews. |
| `VITE_FIREBASE_APP_CHECK_DEBUG_TOKEN` | Dev only | Optional App Check debug token for localhost testing. **Never set in Vercel production.** |
| `GEMINI_API_KEY` | Server only | Optional server-side key if AI endpoints are added. Never expose in client code. |

## Firebase Setup

### 1. Deploy Firestore Rules
Paste the contents of `firestore.rules` into **Firebase Console → Firestore Database → Rules** (database ID configured in `firebase-applet-config.json`), then click **Publish**.

### 2. Grant Admin Access (`/admins/{uid}`)
Admin access is no longer controlled by a hardcoded email address. To grant yourself admin rights:
1. Sign in to the storefront once and verify your email address (`email_verified == true`).
2. In **Firebase Console → Authentication → Users**, copy your **User UID**.
3. Open **Firestore Database → Data** → create collection `admins` (if missing).
4. Add a document whose **Document ID** is your exact **User UID** with fields such as:
   - `label`: `"Store Owner"`
   - `addedAt`: current ISO timestamp string
5. Refresh the storefront. The Admin Dashboard icon will appear automatically.

### 3. Enable Firebase App Check (reCAPTCHA v3)
1. Go to [Google reCAPTCHA Admin](https://www.google.com/recaptcha/admin) and register a **reCAPTCHA v3** site for `valorevitae.vercel.app` (and `localhost` if testing locally).
2. Copy the **Site Key** and **Secret Key**.
3. In **Firebase Console → Build → App Check → Apps**, register your web app with **reCAPTCHA v3** and paste the **Secret Key**.
4. Set `VITE_FIREBASE_APP_CHECK_SITE_KEY` in Vercel (Project Settings → Environment Variables) and in `.env.local` to the **Site Key**.
5. Monitor App Check metrics first; once legitimate traffic verifies cleanly, enable **Enforcement** for Firestore in Firebase Console.

## Vercel Deployment

1. Import the repository into Vercel.
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Add `VITE_FIREBASE_APP_CHECK_SITE_KEY` under **Environment Variables** (Production & Preview).
5. `vercel.json` is pre-configured with permanent redirects for renamed product URLs, SPA fallback rewrites, and HTTP security headers (static files in `dist/products/<slug>/index.html`, `robots.txt`, and `sitemap.xml` are served directly before the fallback).
6. Add `valorevitae.vercel.app` to **Firebase Console → Authentication → Settings → Authorized domains**.
7. Checkout currently supports **UPI** (manual verification via UTR reference) and optional **Cash on Delivery (COD)** — configure your UPI ID and QR code under Admin → Site Settings.

## Policy Drafts

The Shipping, Returns & Refunds, Privacy Policy, and Terms & Conditions pages contain clearly marked placeholders (`[BUSINESS NAME]`, `[ADDRESS]`, `[PHONE]`, `[EMAIL]`, `[RETURN DAYS]`, `[DELIVERY DAYS]`, etc.). Replace all placeholders and have a qualified legal professional review them before going live.
