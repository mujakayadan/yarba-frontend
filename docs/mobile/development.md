# Capacitor Mobile Development & Environments

Yarba packages the existing Vite/React app with Capacitor 8 (`android/` and `ios/`, app ID `com.yarba.app`). The web app on Vercel is unchanged.

## Prerequisites

### All platforms

- Node.js 24 (`24.x` in `package.json`, `.node-version`) and `pnpm` (`>=10.0.0`, `node-linker=hoisted` in `.npmrc` for Capacitor native discovery)
- Built web bundle in `build/` (`capacitor.config.ts` `webDir`)

### Android (Windows or macOS)

- [Android Studio Otter 2025.2.1+](https://developer.android.com/studio)
- Android SDK Platform 36 (`minSdk` 24, `compileSdk`/`targetSdk` 36, 16 KB page size)
- JDK **21** for Gradle (Android Studio's bundled JBR may be Java 25, which is too new for Capacitor 8 / Gradle 8.14)
- Emulator (Pixel-class phone / API 36) or USB-debuggable device
- On Windows, if `pnpm run cap:android` cannot launch Android Studio, set `CAPACITOR_ANDROID_STUDIO_PATH` to `C:\Program Files\Android\Android Studio\bin\studio64.exe`
- Decline the AGP Upgrade Assistant if it offers Android Gradle Plugin 9 (Capacitor 8 needs AGP **8.13** and Gradle **8.14.3**)

### iOS (macOS only)

- Xcode 26+, iOS 16.0+ deployment target, simulator or device (Apple Developer Program required for device signing, Sign in with Apple, TestFlight, and App Store submission; Capacitor 8 uses Swift Package Manager in `ios/App/CapApp-SPM`)

## Commands

| Command                        | Description                                                   |
| ------------------------------ | ------------------------------------------------------------- |
| `pnpm run build`               | Type-check and compile web assets into `build/`               |
| `pnpm run cap:sync`            | Build with `.env.local` and sync into `android/` and `ios/`   |
| `pnpm run cap:sync:staging`    | Build with `.env.native-staging.local` and sync               |
| `pnpm run cap:sync:production` | Build with `.env.native-production.local` and sync            |
| `pnpm run cap:android`         | Build, sync, and open Android Studio                          |
| `pnpm run cap:ios`             | Build, sync, and open Xcode (macOS)                           |
| `pnpm run cap:icons`           | Regenerate native launcher icons and splashes from `logo.svg` |
| `pnpm exec cap run android`    | Sync and launch on a running emulator/device                  |
| `pnpm exec cap run ios`        | Sync and launch on an iOS simulator (macOS)                   |

Typical Android loop on Windows:

```bash
pnpm run build
pnpm exec cap sync android
pnpm exec cap run android
```

## Staging and production environments

Native builds bake `VITE_*` variables at `vite build` time (`scripts/verify-env.mjs` blocks local/non-HTTPS API URLs in native staging/production modes). Copy `.env.native-staging.example` → `.env.native-staging.local` and `.env.native-production.example` → `.env.native-production.local` (never commit `.local` files).

| Mode               | Command                        | Local file                     | Typical API                                                          |
| ------------------ | ------------------------------ | ------------------------------ | -------------------------------------------------------------------- |
| Local emulator     | `pnpm run cap:sync`            | `.env.local`                   | `http://localhost:8000/api/v1` (Android rewrites host to `10.0.2.2`) |
| Staging device     | `pnpm run cap:sync:staging`    | `.env.native-staging.local`    | Public HTTPS staging API                                             |
| Production / store | `pnpm run cap:sync:production` | `.env.native-production.local` | Public HTTPS production API                                          |

### Auth, HTTP, and analytics ownership

| Concern                                               | Owner          | Where                                                                                                            |
| ----------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------- |
| API, CloudFront, Google web client ID, Apple web env  | Frontend build | `VITE_*` via `src/config/env.ts`                                                                                 |
| Capacitor HTTP (skips WebView CORS)                   | Frontend       | `capacitor.config.ts` `plugins.CapacitorHttp`                                                                    |
| WebView CORS if Capacitor HTTP is disabled            | Backend        | `API_CORS_ORIGINS` must include `https://localhost` and `capacitor://localhost`                                  |
| Android Google OAuth client (`com.yarba.app` + SHA-1) | Operator       | Google Cloud Console (not a `VITE_*` var); debug SHA-1 for local builds, Play App Signing SHA-1 for store builds |
| TLS for API and CloudFront                            | Backend / CDN  | Valid HTTPS certificates for native WebViews                                                                     |

- **Google sign-in**: `VITE_GOOGLE_CLIENT_ID` (web client ID matching backend `OAUTH_GOOGLE_WEB_AUDIENCES`) is passed with the raw nonce from `POST /auth/oauth/nonce/google` to `@capgo/capacitor-social-login`, then exchanged at `POST /auth/oauth/google`. Do not pass custom `scopes` on Android unless `MainActivity` implements Capgo's social-login hook.
- **Apple sign-in**: Web uses Apple JS (`VITE_APPLE_SERVICE_ID`, `VITE_APPLE_REDIRECT_URI`). The native app hides Apple until Apple Developer enrollment and iOS implementation.
- **Analytics**: Vercel Analytics does not load when `Capacitor.isNativePlatform()` is true; no native analytics SDK is included.

## Native shell architecture notes

- `BrowserRouter` routes resolve via Capacitor's local HTTPS server (`androidScheme: 'https'`); keep `BrowserRouter`.
- `index.html` uses `viewport-fit=cover` and `MainLayout` tracks `visualViewport` (`--keyboard-inset`) + `SystemBars` (`--safe-area-inset-*`) so header, drawer, footer, and focused inputs clear status bars, home indicators, and the IME. Keep the Android activity on a light `NoActionBar` theme (`#8E5C96` window background, opaque `#F7FAFC` WebView).
- Display font `Dreaming Outloud` is self-hosted in `public/fonts/`.
- Native adapters (run `pnpm exec cap update android` / `ios` after changing native plugins):
  - Session tokens: `@aparajita/capacitor-secure-storage` (Keychain/Keystore, one-time WebView migration)
  - PDF export/share: `@capacitor/filesystem` + `@capacitor/share`
  - Document/photo picking: `@capawesome/capacitor-file-picker` (system pickers, no camera/storage permission)
  - External links & deep links: `@capacitor/browser`, `@capacitor/app-launcher` (`mailto:`/`tel:`), `com.yarba.app://` custom scheme
  - Connectivity & lifecycle: `@capacitor/network` + `navigator.onLine`, `@capacitor/splash-screen` (hides after first auth check or 8s fallback)
  - Account deletion: Settings → Data & privacy (`DELETE` confirmation; password accounts send `current_password`)
- Phone UX: card layouts below `md`, stacked document view actions, full-screen confirm dialogs on small phones, >=44px navigation/menu targets, portrait lock.
- Debugging: `adb logcat --pid=$(adb shell pidof com.yarba.app)` and filter for `Capacitor/Console`. Never commit signing keystores, `android/keystore.properties`, `android/local.properties`, or Apple certificates.
