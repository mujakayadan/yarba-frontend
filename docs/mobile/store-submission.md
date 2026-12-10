# Mobile Store Submission, Compliance & Billing

Owner: Muja Kayadan (`admin@yarba.app`). Ship **Google Play first** as an **Individual** account ($25); Apple App Store / TestFlight follows after Apple Developer Program enrollment.

## Billing decision (v1)

**v1 is free.** iOS and Android apps do not sell digital goods — there is no StoreKit, Google Play Billing, web checkout, credit pack, or subscription SKU. All core features (account, profile, portfolio, resume/cover letter generation & PDF export/share, public `{subdomain}.yarba.app` site, job applications/agent tokens, data export & account deletion) are included with sign-in.

- List both store entries as **Free** with **No in-app purchases**.
- Never add "Buy on the website", "Subscribe", or external pricing CTAs in the Capacitor shell.
- Future paid digital unlocks (AI credits, templates, hosting tiers) require a separate epic implementing StoreKit / Google Play Billing.

## Store identity & listing copy

| Field                     | Value                                             |
| ------------------------- | ------------------------------------------------- |
| App name                  | `Yarba`                                           |
| Bundle / package          | `com.yarba.app` (locked on first Play AAB upload) |
| Price                     | Free (no IAP, no ads)                             |
| Play account              | Individual / personal                             |
| Support / Privacy / Terms | `https://yarba.app/support`, `/privacy`, `/terms` |
| Website                   | `https://yarba.app`                               |

### App Store (iOS, future)

- **Subtitle (30):** `AI resumes and portfolios`
- **Category:** Productivity (secondary: Business) | **Age:** 13+
- **Keywords (100):** `resume,cover letter,cv,portfolio,career,pdf,job application`
- **Description:** Yarba helps you build a career portfolio and turn it into tailored resumes and cover letters. Import your experience, generate documents with AI, edit them, and export PDFs. Optionally publish a public portfolio site on a yarba.app subdomain. Free, no in-app purchases. Delete your account in Settings → Data & privacy (`DELETE`, 7-day grace period).

### Google Play

- **Short description (80):** `Build AI-tailored resumes, cover letters, and a public portfolio.`
- **Category:** Productivity | **Tags:** `resume`, `career`, `productivity` | **Age:** 13+
- **Full description:** Yarba is a career-document app. Keep one portfolio and generate resumes and cover letters tailored to a job: import a resume or enter experience; generate, edit, and export/share PDFs; optionally publish a site at a `yarba.app` subdomain; delete your account in-app (Settings → Data & privacy). Free, no in-app purchases. Uses internet only (`INTERNET` permission); no camera; document and photo picking uses the system picker. Android sign-in uses email/password and Google Credential Manager (no Sign in with Apple).
- **Graphics (operator):** 512×512 32-bit PNG icon (`pnpm run cap:icons` generates `public/icon-512.png`), 1024×500 feature graphic, and at least 2 phone screenshots (9:16 or 16:9) of the **production** UI on a phone (login, resume list, PDF preview, Settings → Data & privacy — never desktop browser windows).

## App Review notes & native integrations

Yarba is a career-document app, not a thin website wrapper (`com.yarba.app` loads a local Vite bundle over `https`, uses native Capacitor integrations, and has no ads or IAP).

- **Demo account (fill before submission):** Email / Password with completed portfolio and at least one resume.
- **Shipped native integrations:** Capacitor HTTP (`CapacitorHttp`), branded coral splash + safe areas + portrait lock (`SystemBars`, `SplashScreen`), IME keyboard inset + 44px phone targets, Android Google Credential Manager (`@capgo/capacitor-social-login` → `/auth/oauth/google`), Keychain/Keystore JWT storage (`@aparajita/capacitor-secure-storage`), PDF export & system share sheet (`@capacitor/filesystem`, `@capacitor/share`), system document/photo picker (`@capawesome/capacitor-file-picker`, no camera permission), external browser & `com.yarba.app://` deep links (`@capacitor/browser`, `@capacitor/app-launcher`), network/lifecycle resume refresh (`@capacitor/network`), and in-app account deletion (`POST/GET/DELETE /api/v1/account/deletion`, type `DELETE`, password accounts send `current_password`, 7-day grace window).
- **Not in this build:** Sign in with Apple on native (hidden until Apple Developer Program enrollment; backend audience reserved as `com.yarba.app`).
- **Reviewer walkthrough:** (1) Cold start shows coral Yarba splash until login/dashboard renders; (2) Sign in and verify Dashboard, Resumes, long editor IME scroll, and Settings → Data & privacy; (3) Verify status bar readability and footer clearance; (4) Rotate (stays portrait); (5) Background/resume restores session cleanly; (6) Airplane mode shows Connection required + Try again; (7) Test deletion flow + cancel; (8) Verify stacked phone actions & >=44px drawer/menu controls.

## Google Play Console paste pack

### App content declarations

| Question                                | Answer                                                                                       |
| --------------------------------------- | -------------------------------------------------------------------------------------------- |
| Privacy policy                          | `https://yarba.app/privacy`                                                                  |
| Ads / News / COVID / Gov / Fin / Health | **No**                                                                                       |
| App access                              | **All or some functionality is restricted** — sign-in required; supply reviewer demo account |
| Target audience                         | **13 and older** (not designed for children)                                                 |
| Pricing & distribution                  | Free, no IAP, all countries, no ads                                                          |

### Data safety

- **Collects data?** **Yes**, **does not share** with third parties for their own purposes (hosting, email, object storage, and Yarba auth process data only for Yarba).
- **Encrypted in transit?** **Yes** (HTTPS to `api.yarba.app`).
- **Deletion available?** **Yes** (in-app Settings → Data & privacy + `https://yarba.app/privacy`).
- **No native analytics / no crash SDK / no ads** (Vercel Analytics is web-only and never loads in Capacitor). Android permission: `INTERNET` only.
- **Collected types** (all Collected = Yes, Shared = No, Ephemeral = No, Encrypted = Yes):
  - **Required:** Name, Email address, User IDs, App interactions, Device or other IDs (session tokens, server IP/logs for security/rate limits).
  - **Optional:** Address & Phone number (profile), Race/ethnicity & Other info (gender identity, veteran status, salary/eligibility prefs for autofill, with consent), Photos (profile picture), Files and docs (resume/PDF/DOCX upload), Other in-app messages (public-site visitor chat when enabled), Other user-generated content (portfolio, resumes, cover letters, public site).
  - **Not collected (`No`):** Political/religious beliefs, Sexual orientation, Approximate/Precise location (no GPS), Financial info (encrypted apply creds are user-stored, not payment/credit), Health/fitness, Videos, Audio, Calendar/Contacts, SMS/Emails (server sends transactional mail), Search history, Installed apps, Web browsing history, Crash logs/Diagnostics/Performance. Advertising/marketing purpose: **never** selected.

### IARC content rating

All violence, sexual content, language, controlled substances, gambling, location sharing, unrestricted browser, and IAP questions = **No**. **Users can interact/share UGC** and **Users can communicate** = **Yes** (public portfolios and optional visitor chat; `/report` handles abuse per Acceptable Use Policy). Expect Teen / PEGI 12-class rating due to UGC capability.

## Compliance & readiness scorecard

| Area                                        | Status   | Notes                                                                                    |
| ------------------------------------------- | -------- | ---------------------------------------------------------------------------------------- |
| Legal pages, `/account/deletion`, `/report` | Pass     | Versioned Terms/Privacy, in-app deletion, public abuse reporting                         |
| Billing decision & Data safety              | Pass     | v1 free, no IAP, no native analytics                                                     |
| Capacitor Android/iOS projects & adapters   | Pass     | `minSdk` 24, `targetSdk` 36, iOS 16.0, 16 KB page size, JDK 21, Capacitor 8.6.2          |
| Supported devices (v1)                      | Target   | Android 8–16 (API 26–36) phone 360–430px; iOS 16+ iPhone (iPad/tablets best-effort)      |
| Apple Developer / Play Console              | Operator | Play Individual ($25) + 12 testers / 14-day closed test; Apple enrollment later          |
| Native Google SHA-1 + device pass           | Operator | Register Play/debug SHA-1 in Google Cloud Console for `com.yarba.app` + verify on device |
| iOS Mac verification + Apple login          | Blocked  | Needs macOS + Apple Developer enrollment                                                 |
| TalkBack / VoiceOver pass                   | Open     | Complete before submission or record waiver                                              |
