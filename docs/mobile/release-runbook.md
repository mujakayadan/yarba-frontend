# Mobile Release Runbook & QA Matrix

## Version policy

Keep these three aligned so every binary maps to a git commit:

| Field                         | Location                                                                 | Current                                          |
| ----------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------ |
| Marketing version             | `package.json` `version`, Android `versionName`, iOS `MARKETING_VERSION` | `0.1.0`                                          |
| Android `versionCode`         | `android/app/build.gradle`                                               | `3` — increment by 1 for every Play upload       |
| iOS `CURRENT_PROJECT_VERSION` | `ios/App/App.xcodeproj/project.pbxproj`                                  | `1` — increment by 1 for every TestFlight upload |

Never reuse a `versionCode` or `CURRENT_PROJECT_VERSION`.

## CI debug APK (Mobile release workflow)

1. GitHub → Actions → **Mobile release** → Run workflow (`workflow_dispatch`).
2. `quality` job must pass `pnpm run check`, `pnpm run build`, and `pnpm test`.
3. `android-debug` builds and uploads `yarba-android-debug` (`android/app/build/outputs/apk/debug/app-debug.apk`), signed with the Android debug key for internal testing only (not Play).

Until `VITE_*` secrets/variables are configured in GitHub Actions, build staging/production device bundles locally using `.env.native-staging.local` / `.env.native-production.local`.

## Local builds

### Debug APK

```bash
pnpm install --frozen-lockfile
pnpm run cap:sync
cd android
./gradlew assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`.

### Signed Play bundle (AAB)

Ensure gitignored `android/keystore.properties` points to the upload keystore outside the repo (`android/app/build.gradle` fails release builds if missing):

```bash
pnpm run cap:sync:production
cd android
./gradlew bundleRelease
```

Output: `android/app/build/outputs/bundle/release/app-release.aab`.

Play App Signing holds the app signing key after the first upload. TestFlight requires an App Store Connect API key, signing certificate, provisioning profile, and a macOS runner. Rollback: halt the store release and ship the previous `versionCode` / `CURRENT_PROJECT_VERSION` (Vercel web rollback is independent).

## Launch checklist (Android first)

- [ ] Google Play Console enrolled as **Individual** ($25); app record `com.yarba.app` with [store-submission.md](./store-submission.md) answers
- [ ] Feature graphic (1024×500), 512×512 icon, and phone screenshots of production UI uploaded
- [ ] Support (`https://yarba.app/support`), Privacy (`https://yarba.app/privacy`), and Terms (`https://yarba.app/terms`) URLs verified
- [ ] Reviewer demo account populated in submission notes
- [ ] Signed AAB uploaded to Play **closed testing** (12 testers opted in for 14 days), then apply for production
- [ ] Before iOS submit (later): Apple Developer Program enrollment, Sign in with Apple implemented against `/auth/oauth/apple` (or listing copy updated), iOS Simulator + VoiceOver QA on macOS, TestFlight build
- [ ] Post-launch 72h monitoring: watch Play/App Store crash reports, `admin@yarba.app`, and `/report`

## Mobile QA matrix

Baseline: 18 September 2026 (Owner: Muja Kayadan). Statuses: **Pass**, **Fail**, **Blocked**, **Not run**. Do not mark iOS **Pass** without a Mac, native Google **Pass** without a physical/emulator device pass with SHA-1 configured, or Sign in with Apple **Pass** until Apple Developer enrollment and iOS implementation.

### Release targets & Vitest adapter coverage

| Measure            | Target                                                                                      | Evidence / Tests                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Cold start         | Coral Yarba splash hides after first usable React frame (or 8s `NATIVE_SPLASH_FALLBACK_MS`) | `src/platform/nativeShell.test.ts` (Pass); Android verified; re-time on mid-range device pre-submit |
| Route transitions  | Nested paths resolve through `index.html` with no blank screen                              | `BrowserRouter` over Capacitor HTTPS server                                                         |
| Long editor scroll | Focused inputs stay above IME; no horizontal overflow on phone widths (360–430 CSS px)      | Android phone verified                                                                              |
| PDF                | In-app preview; native Share PDF opens system sheet                                         | `src/utils/pdfDownload.test.ts` (Pass); Android verified                                            |
| Connectivity       | Airplane mode shows Connection required with Try again                                      | `src/platform/networkStatus.test.ts`, `appLifecycle.test.ts`, `NativeLifecycle.test.tsx` (Pass)     |
| Secure storage     | JWT stored in Keychain / Keystore; one-time WebView migration                               | `src/platform/secureStorage.test.ts` (Pass)                                                         |
| Deep links / URLs  | External `https` leaves WebView; `mailto:` opens Mail; `com.yarba.app://` restores routes   | `src/platform/nativeDeepLinks.test.ts`, `NativeUrlHandlers.test.tsx`, `src/utils/openUrl.test.ts`   |
| File / photo pick  | System document and photo pickers without camera permission                                 | `src/platform/nativeFilePicker.test.ts` (Pass)                                                      |

### Critical flows

| Flow                                         | Android                     | iOS                        | Notes                                                                     |
| -------------------------------------------- | --------------------------- | -------------------------- | ------------------------------------------------------------------------- |
| Cold start splash → login or dashboard       | Pass                        | Blocked (Mac)              | 8s fallback hide                                                          |
| Email/password sign-in                       | Not run on device this pass | Blocked (Mac)              | `/auth/password/*`                                                        |
| Native Google sign-in                        | Not run on device this pass | Blocked (Mac)              | Capgo Credential Manager → `/auth/oauth/google` (`com.yarba.app` + SHA-1) |
| Sign in with Apple                           | N/A on Android              | Blocked (Apple enrollment) | Hidden in native build; web uses Apple JS                                 |
| Onboarding import / document & image pick    | Pass                        | Blocked (Mac)              | No camera permission                                                      |
| Resume list cards + generate/edit            | Pass phone layouts          | Blocked (Mac)              | Full generate/edit not re-run on device this pass                         |
| Resume & cover letter PDF preview + Share    | Pass                        | Blocked (Mac)              | System share sheet                                                        |
| Deep link `com.yarba.app://` & external URL  | Pass                        | Blocked (Mac)              | System browser / Mail / route restore                                     |
| Background / resume session refresh          | Pass                        | Blocked (Mac)              | Refreshes session and query cache                                         |
| Airplane mode Connection required            | Pass                        | Blocked (Mac)              | Shows Try again                                                           |
| Logout                                       | Not run on device this pass | Blocked (Mac)              | Clears Keychain/Keystore                                                  |
| Account deletion (Settings → Data & privacy) | Pass UI                     | Blocked (Mac)              | Type `DELETE`; 7-day grace period                                         |
| Phone stacked actions / 44px targets         | Pass                        | Blocked (Mac)              | Tablet/iPad not a v1 target                                               |
| Portrait lock                                | Pass                        | Blocked (Mac)              |                                                                           |

### Accessibility (screen readers)

TalkBack (Android) and VoiceOver (iOS) checks for auth, drawer/nav, forms/validation, dialogs (delete, PDF close), and destructive confirmations are **Not run** (Android) / **Blocked (Mac)** (iOS). Do not submit without completing or signing a waiver.

### Open items & waivers (no P0 defects)

| Item                      | Severity | Status  | Owner    | Notes                                                                      |
| ------------------------- | -------- | ------- | -------- | -------------------------------------------------------------------------- |
| iOS evidence              | P1       | Open    | Operator | Needs a Mac (not a product defect)                                         |
| TalkBack / VoiceOver      | P1       | Open    | Operator | Not executed                                                               |
| Native Google device pass | P1       | Open    | Operator | Needs Android OAuth client SHA-1 + device run                              |
| Sign in with Apple        | P1       | Blocked | Operator | Needs Apple Developer enrollment + iOS implementation                      |
| `ReportAbusePage` Vitest  | P3       | Open    | Frontend | Stabilized with `maxWorkers: 2` / `testTimeout: 15000` in `vite.config.ts` |

Re-run Android QA after syncing: `pnpm run cap:sync && pnpm exec cap run android` (or `ios` on macOS).
