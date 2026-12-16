# Campus Event Registration & Check-In Portal

A single-page **React + TypeScript + Tailwind CSS** web application powered by **Firebase Authentication (Google Sign-In)**, **Cloud Firestore (real-time sync + offline persistence + security rules)**, **Firebase Remote Config**, **Firebase Analytics & Performance Monitoring**, **Firebase App Check**, and **Firebase Hosting** — built for the **100% free Firebase Spark plan**.

## Features

1. **Google Sign-In (`Firebase Auth`)**
   - Students and organizers authenticate using Google Sign-In.
   - Verified email is locked to each registration to prevent spoofing.
2. **One-Time Student Registration & Live Digital Event Pass (`Cloud Firestore`)**
   - Atomic Firestore transaction enforces **one registration per Google account** (Name, Roll Number, Branch, Year, Institution/Organization, and verified Email).
   - **Firestore Offline Persistence (`persistentLocalCache`)** caches passes locally in IndexedDB so passes remain viewable even in poor venue network conditions.
   - Returning students see their **Digital Event Pass** with scannable **QR code**, live status (`Registered` → `Approved` → `Checked In`), **Download Pass (PNG)**, and **Print / Save PDF**.
3. **Organizer Approval & QR Check-In Dashboard**
   - Restricted to emails in `VITE_ORGANIZER_EMAILS` (enforced both in UI and `firestore.rules`).
   - Live KPIs, branch filter chips, search (`/` shortcut), status filters, **Approve** / **Undo**, **Undo Check-In**, and **Export CSV**.
   - **QR Scanner Modal**: Camera QR scanning (`jsqr`), **Upload QR** from image/screenshot, manual Pass ID/Roll lookup, and **Auto check-in on scan**.
4. **Live Cloud Ops & Security (`Remote Config`, `Analytics`, `Performance`, `App Check`)**
   - **Remote Config** parameters (optional in Firebase Console):
     - `registration_open` (Boolean, default `true`): pause/open new registrations live without redeploying.
     - `announcement_banner` (String, default `""`): show a live dismissible announcement bar across the portal.
     - `max_capacity` (Number, default `0`): display seat capacity (`total / maxCapacity`) on the Organizer Dashboard.
   - **Analytics & Performance Monitoring**: automatically initializes when `VITE_FIREBASE_MEASUREMENT_ID` is set and logs `login`, `registration_submitted`, `pass_downloaded`, `organizer_approved`, and `qr_checked_in`.
   - **App Check (`Google Cloud Fraud Defense / reCAPTCHA Enterprise`)**: automatically activates with `ReCaptchaEnterpriseProvider` when `VITE_RECAPTCHA_SITE_KEY` is set in `.env`.

---

## Setup & Deployment

1. Fill in `.env` with your Firebase Web App config (`VITE_FIREBASE_*`), `VITE_ORGANIZER_EMAILS`, and optional `VITE_RECAPTCHA_SITE_KEY`.
2. Run locally:
   ```bash
   npm run dev
   ```
3. Deploy Firestore rules & Hosting:
   ```bash
   npx firebase login
   npm run deploy
   ```
