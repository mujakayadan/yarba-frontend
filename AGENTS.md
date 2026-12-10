# Agent Guide (YARBA Frontend)

Frontend SPA for **YARBA** (`mujakayadan/yarba-frontend`), communicating with the FastAPI backend (`mujakayadan/yarba-backend`) over REST.

## Stack & Tooling

- **Runtime & Package Manager**: Node.js `24.x` (`.node-version`), `pnpm` (`packageManager: pnpm@12.26.0`, `node-linker=hoisted` in `.npmrc` for Capacitor native discovery), exact dependency pins (`save-exact=true`).
- **UI**: React 19, TypeScript (`typescript@7.0.2`), Vite 8, Material UI 9 (`@mui/material`, `@mui/icons-material`), `Inter` body font (`index.html`) + self-hosted `Dreaming Outloud` display font (`public/fonts/`).
- **Routing & Server State**: React Router 7, TanStack Query 5 (`src/hooks/`, `src/lib/queryKeys.ts`), Axios (`src/services/`).
- **API Types**: `openapi-typescript` (`pnpm run gen:api` -> `src/types/api.generated.ts`).
- **Lint, Format & Type-Check**: Biome (`biome.json`) + `tsc` across both `tsconfig.json` (`src/`) and `tsconfig.node.json` (`vite.config.ts`, `capacitor.config.ts`, `capacitor.config.test.ts`).
- **Mobile & Testing**: Capacitor 8 (`android/`, `ios/`, docs in `docs/mobile/`), Vitest 5 + React Testing Library.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm run dev                 # Vite dev server (port 3000)
pnpm run check               # Biome check + tsc (app + node configs)
pnpm run lint                # Biome lint
pnpm run format              # Biome format --write
pnpm run format:check        # Biome format check
pnpm run build               # Production Vite build (tsc + vite build)
pnpm test                    # Vitest suite
pnpm run gen:api             # Regenerate src/types/api.generated.ts from OpenAPI
pnpm run cap:sync            # Build (.env.local) + sync Capacitor Android/iOS
pnpm run cap:sync:staging    # Native build (.env.native-staging.local) + sync
pnpm run cap:sync:production # Native build (.env.native-production.local) + sync
```

## Architecture & Conventions

- **Services & Query Layer**: Keep all Axios calls in `src/services/`; never call `axios` directly from components. Read server data via TanStack Query hooks in `src/hooks/` using keys from `src/lib/queryKeys.ts`, and invalidate related keys after mutations.
- **UI & Forms**: Use MUI 9 components consistently; import `Grid` from `src/mui/Grid.tsx` when using legacy `item`/`xs` props. Use `useState` for local form state (or dedicated editor hooks like `usePortfolioEditForm`), disable submit buttons while pending, and show explicit loading/error states (`CircularProgress`/`Skeleton`, `Alert`/`Snackbar`). Confirm destructive actions.
- **Typing & Clean Code**: Strict TypeScript; avoid `any`, unused code, commented-out blocks, fallback shims, and history-narration comments. Keep files focused and readable. Use `safeExternalHref` (`src/utils/openUrl.ts`) for external links.
- **Environment & Security**: Access `VITE_*` variables only via `src/config/env.ts`. Never commit `.env*` secrets (`.env.example`, `.env.native-*.example` are templates only) or native signing credentials.
- **Testing**: Add focused Vitest + React Testing Library coverage (`*.test.ts` / `*.test.tsx`) for changed behavior; mock Axios/service layers in tests.

## GitOps & PR Policy

- Default integration branch is **`dev`**; feature/fix/chore branches cut from `dev` and open PRs into `dev` using `<github-user>/<type>/<kebab-name>` and Conventional Commits titles (enforced by `.github/workflows/pr-policy.yml`).
- Production **`main`** accepts promotion PRs only from `dev` (or `qa`/`staging`/`dependabot/*`).
- Local pre-commit runs Husky + `lint-staged` (`pnpm exec biome check --write`). CI runs `pnpm install --frozen-lockfile`, `pnpm run check`, `pnpm run build`, and `pnpm test`.
