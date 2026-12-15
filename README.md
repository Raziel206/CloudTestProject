# Campus Event Registration & Check-In Portal

A single-page **React + TypeScript** web application powered by **Firebase Authentication (Google Sign-In)**, **Cloud Firestore (real-time sync + security rules)**, and **Firebase Hosting** — designed for the **100% free Firebase Spark plan** (no billing account required).

## Features

1. **Google Sign-In (`Firebase Auth`)**
   - Students and organizers authenticate using Google Sign-In.
   - Verified email is locked to each registration to prevent spoofing.
2. **One-Time Student Registration & Live Digital Event Pass (`Cloud Firestore`)**
   - Atomic Firestore transaction enforces **one registration per Google account** AND **unique Roll Number** (`rollIndex`).
   - Returning students immediately see their **Digital Event Pass** with scannable **QR code**, Pass ID, and live check-in status (`Registered` → `Checked In` without page refresh).
   - Includes **Download Pass (PNG)** and **Print / Save PDF**.
3. **Organizer Check-In Dashboard (Same Page, Access-Controlled)**
   - Visible **only** to emails listed in `VITE_ORGANIZER_EMAILS` and enforced server-side in `firestore.rules`.
   - Live KPIs: **Total Registered**, **Checked In**, **Pending Arrival**, **Attendance Rate (%)**, and **Branch Breakdown** filter chips.
   - Instant search (`/` shortcut) by **Name**, **Roll Number**, **Pass ID**, or **Email**, plus **Status** filters.
   - **Built-in Camera QR Scanner** (with auto-check-in toggle, duplicate check-in alert, and manual Pass ID / Roll lookup).
   - One-click **Mark Checked In**, **Undo Check-In**, and **Export CSV**.

---

## Setup & Free-Plan Deployment

### 1. Create a Firebase Project (Spark Free Plan)
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project (keep it on the **Spark free plan** — no billing needed).
2. Enable **Authentication → Sign-in method → Google**.
3. Enable **Firestore Database → Create database** (start in production mode).
4. Go to **Project Settings → Your apps → Web (`</>`)** and copy your Web App config.

### 2. Fill `.env`
Open `.env` in the project root and paste your values:
```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...

VITE_ORGANIZER_EMAILS=your.email@gmail.com,coorganizer@gmail.com
```
*(Optional: customize `VITE_EVENT_NAME`, `VITE_CLUB_NAME`, `VITE_EVENT_DATE`, `VITE_EVENT_VENUE`, and `VITE_PASS_PREFIX`.)*

### 3. Run Locally
```bash
npm run dev
```
*(Automatically syncs `.env` → `firestore.rules` & `.firebaserc` via `scripts/sync-firebase-config.mjs`.)*

### 4. Deploy to Firebase Hosting & Firestore Rules
Using the locally installed `firebase-tools`:
```bash
npx firebase login
npm run deploy
```
This syncs your organizer emails into `firestore.rules`, builds `dist/`, and deploys **both** Firestore Security Rules and Firebase Hosting in one command.

