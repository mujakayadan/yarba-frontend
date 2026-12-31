# YARBA Frontend

Frontend for **YARBA** — an AI-powered resume, cover letter, portfolio, and job-application platform.

[![CI](https://github.com/mujakayadan/yarba-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/mujakayadan/yarba-frontend/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/License-Elastic%202.0-005571)](LICENSE)

[Try Yarba](https://yarba.app/) · [Watch the walkthrough](https://www.youtube.com/watch?v=8PDiqARL_Rw)

Follow one project from a [portfolio entry](https://www.youtube.com/watch?v=8PDiqARL_Rw&t=45s) to a [résumé tailored to a Rust role](https://www.youtube.com/watch?v=8PDiqARL_Rw&t=64s) and a [personal website](https://www.youtube.com/watch?v=8PDiqARL_Rw&t=124s).

## Features

The web app is the primary UI for [yarba-backend](https://github.com/mujakayadan/yarba-backend). Highlights:

| Area                            | What you can do                                                                                                                         |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Portfolio**                   | Build and edit your career dataset (experience, skills, projects, life story) — the source of truth for all AI output                   |
| **Resumes & cover letters**     | Generate tailored Typst PDFs from portfolio + job posting; edit and download                                                            |
| **Job scraping**                | Paste a job URL to extract title and description for resume/cover-letter tailoring                                                      |
| **Applications**                | Track job applications and statuses                                                                                                     |
| **One-click portfolio website** | Choose theme → subdomain → **Create & Deploy** → live site at `{subdomain}.yarba.app`                                                   |
| **Portfolio chatbot**           | Enable an AI assistant on your deployed site (Settings on Website page); uses portfolio + life story; optional Calendly link in profile |
| **Profile & preferences**       | Personal info, life story, LLM/prompt preferences, application settings (for autofill), agent tokens (PATs)                             |
| **Onboarding**                  | Guided setup: personal info, portfolio upload/review, life story, preferences                                                           |

Browser **auto-apply** (Playwright agent) runs via the backend CLI (`scripts/apply.py`) — see the [backend AGENTS.md](https://github.com/mujakayadan/yarba-backend/blob/main/AGENTS.md).

## Related repositories

| Repo                 | URL                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------- |
| Frontend (this repo) | [github.com/mujakayadan/yarba-frontend](https://github.com/mujakayadan/yarba-frontend) |
| Backend              | [github.com/mujakayadan/yarba-backend](https://github.com/mujakayadan/yarba-backend)   |

## Prerequisites

- Node.js 24 (`24.x`)
- pnpm 10+ (`pnpm@12.26.0` pinned via `packageManager`)
- [YARBA backend](https://github.com/mujakayadan/yarba-backend) running locally or deployed
- A Google Cloud OAuth web client ID (`VITE_GOOGLE_CLIENT_ID`) when Google sign-in is enabled

## Setup

```bash
git clone https://github.com/mujakayadan/yarba-frontend.git
cd yarba-frontend
pnpm install
cp .env.example .env.local
```

Edit `.env.local` with your backend URL (e.g. `http://localhost:8000/api/v1`) and, for Google sign-in, the web client ID. Capacitor Google uses that same web client ID through Capgo. The Android OAuth client (package `com.yarba.app` + SHA-1) is registered in Google Cloud Console and is not an env var.

See [SECURITY.md](./SECURITY.md) for guidance on credentials and OAuth client IDs.

## Mobile (Capacitor)

The same Vite build packages for Android and iOS (`com.yarba.app`):

- [Mobile development & environments](./docs/mobile/development.md)
- [Mobile release runbook & QA matrix](./docs/mobile/release-runbook.md)
- [Store submission, compliance & billing](./docs/mobile/store-submission.md)

Android Studio is sufficient for emulator runs on Windows. A macOS machine is required for iOS Simulator and Xcode builds.

## Scripts

| Command                        | Description                                                             |
| ------------------------------ | ----------------------------------------------------------------------- |
| `pnpm start` / `pnpm run dev`  | Vite dev server (port 3000)                                             |
| `pnpm run check`               | Biome check + TypeScript check (`tsconfig.json` & `tsconfig.node.json`) |
| `pnpm run lint`                | Biome lint                                                              |
| `pnpm run format`              | Biome format (write)                                                    |
| `pnpm run format:check`        | Biome format (check only)                                               |
| `pnpm run build`               | Type-check + production Vite build                                      |
| `pnpm run preview`             | Preview production build locally                                        |
| `pnpm test`                    | Run Vitest tests                                                        |
| `pnpm run gen:api`             | Generate `src/types/api.generated.ts` via `openapi-typescript`          |
| `pnpm run cap:sync`            | Copy `build/` into Capacitor iOS/Android projects (`.env.local`)        |
| `pnpm run cap:sync:staging`    | Native sync using `.env.native-staging.local`                           |
| `pnpm run cap:sync:production` | Native sync using `.env.native-production.local`                        |
| `pnpm run cap:android`         | Build, sync, and open Android Studio                                    |
| `pnpm run cap:ios`             | Build, sync, and open Xcode (macOS)                                     |

## Stack

YARBA frontend is a **React 19 + TypeScript 7** SPA built with **Vite 8**, styled with **MUI 9** (`Inter` font + self-hosted `Dreaming Outloud` display font), and wired to a **FastAPI** backend. See [AGENTS.md](./AGENTS.md) for coding conventions.

```mermaid
flowchart TB
  subgraph client["Browser (this repo)"]
    UI["React 19 + MUI 9"]
    Router["React Router 7"]
    Query["TanStack Query 5"]
    Services["Axios services<br/>src/services/"]
    UI --> Router
    UI --> Query
    Query --> Services
  end

  subgraph auth["Authentication"]
    Providers["Password, Google, web Apple"]
    Providers -->|"credentials or ID token"| Services
    Services -->|"JWT"| Local["Token storage"]
  end

  subgraph platform["Platform"]
    Vite["Vite 8 build"]
    Vercel["Vercel deploy"]
    Capacitor["Capacitor 8 iOS/Android"]
    Vite --> Vercel
    Vite --> Capacitor
  end

  Services --> API["YARBA backend<br/>FastAPI REST"]
  client --> Providers
  client --> Vite
```

### Core libraries

| Layer          | Technology                   | Notes                                                                |
| -------------- | ---------------------------- | -------------------------------------------------------------------- |
| UI             | React 19, `typescript@7.0.2` | Functional components; strict typing                                 |
| Build          | Vite 8                       | Dev server on port 3000; `pnpm run build`                            |
| Mobile         | Capacitor 8                  | `android/` + `ios/`; see `docs/mobile/`                              |
| Components     | Material UI 9, Emotion       | MUI only for UI; use `Grid` from `src/mui/Grid.tsx`                  |
| Routing        | React Router 7               | Pages under `src/pages/`                                             |
| Server state   | TanStack Query 5             | Hooks in `src/hooks/`; keys in `src/lib/queryKeys.ts`                |
| HTTP & Types   | Axios, `openapi-typescript`  | API calls via `src/services/`; generated types in `api.generated.ts` |
| Auth           | Backend password + OAuth     | Google via GIS or Capgo; Apple JS on web; raw nonce to the backend   |
| PDF / markdown | react-pdf 11, react-markdown | Resume/cover letter preview                                          |
| Env            | `VITE_*`                     | Loaded via `src/config/env.ts`                                       |

### Lint, format & type-checking

| Tool                    | Config                                | Role                                                        |
| ----------------------- | ------------------------------------- | ----------------------------------------------------------- |
| **Biome**               | `biome.json`                          | `pnpm run lint`, `pnpm run format`, `pnpm run format:check` |
| **TypeScript 7**        | `tsconfig.json`, `tsconfig.node.json` | `pnpm run check`                                            |
| **Husky + lint-staged** | `.husky/pre-commit`                   | On `git commit`: `biome check --write` on staged files      |
| **Vitest**              | `vite.config.ts`                      | `pnpm test` — Vitest + Testing Library                      |

CI runs `pnpm install --frozen-lockfile`, `pnpm run check`, `pnpm run build`, and `pnpm test` on every pull request and push to `main` and `dev`.

## Deployment

Configured for **Vercel** (`vercel.json`: `pnpm install --frozen-lockfile` + `pnpm run build`). Set all `VITE_*` environment variables in Vercel project settings.

## Documentation and contributing

- [Troubleshooting guide](TROUBLESHOOTING.md)
- [Security policy](SECURITY.md)
- [Contributing guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Agent guide](AGENTS.md)

## License

This project is licensed under the [Elastic License 2.0](./LICENSE) (ELv2). The source is available for use, study, and contribution, but you may not provide it to third parties as a hosted or managed service that offers a substantial set of YARBA’s features. Third-party dependencies retain their own licenses.

## Portfolio input

Use selectable PDF or DOCX text, clear section headings and separate dates for each role. Put each achievement on its own marked line. Give the action, context and a verified result. Check imported dates, units and links with **Edit before saving**. The editor flags long paragraphs and multiline entries without limiting what you can save. Use Shift+Enter between achievements and choose whether to keep the text together or split it into rows. Keep wrapped lines of one claim together.

## Resume generation

Vercel AI Gateway can retry a request on another model within the same job. The gateway key stays on the backend.

Creation and regeneration each send an idempotent request and follow the returned job through an authenticated SSE connection. The progress link includes the job ID and can be reopened after a refresh. The resumes list shows active jobs separately from collapsed past failures. Review a failed attempt to retry it, or dismiss it across devices while retaining the direct link. MCP verification runs stay out of the list. Authenticated requests share a session refresh within a minute of token expiry and retry an unexpected 401 once. If streaming fails, the client checks job status and reconnects. Cancelling before finalization stops publication. Retry resumes a failed job when the server allows another attempt.

While a job runs, **Play while you wait** opens Chicken Ninja in a sandboxed frame. Sound starts off. Scores last for the current game session. Completion pauses play and shows **View my résumé**. Without the game, the page opens the finished résumé automatically. With optional web analytics enabled, the page counts waiting room views, game opens and observed completions. Scores stay in the game.

The Vite build bundles the [Chicken Ninja browser edition](https://github.com/mujakayadan/chicken-ninja/tree/e38108777e9c85d9bb33107b0c39db4cc0448d11) from `games/chicken-ninja` separately. The waiting-room edition uses session scores, embedded controls and a pause message from the parent. Game and font licenses ship in `public/chicken-ninja-license.txt` and `public/chicken-ninja-font-license.txt`.

Apply Kit continues with the cover letter and application after the résumé is ready. Keep the creation page open for those steps, or return to the progress link in the same tab. The résumé remains available if a later step fails.
