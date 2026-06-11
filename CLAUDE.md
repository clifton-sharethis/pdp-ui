# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**pdp-ui** — the Predactiv Data Platform UI, a React 18 + TypeScript + Vite SPA. It talks to the APA backend (`apa-api`) via a REST API. This is one of four repos that compose the project; see `CLAUDE.local.md` for the others (`apa-api`, `datasphere-ui`, `datasphere-api`).

## Commands

```bash
npm run dev       # Vite dev server (requires .env with VITE_API_URL)
npm run build     # tsc -b (typecheck) then vite build
npm run lint      # eslint over the repo
npm run preview   # serve the production build
```

- **There is no test runner** in this repo — `npm run build` (which runs `tsc -b`) and `npm run lint` are the only verification gates. Run both before considering a change done.
- **Node 20** is required.
- A `.env` with `VITE_API_URL` is required to run (e.g. `VITE_API_URL=https://platform-api-dev.predactiv.com`). It is the only env var; access it via `getApiUrl()` from `src/lib/services/request.ts`, not `import.meta.env` directly.
- **Help content** lives in the `pdp-ui-help-submodule` git submodule (a separate repo). Never edit files inside it. `postinstall` initializes it; `prebuild` runs `scripts/generate-help-routes.js` (regenerating `src/lib/help-routes.generated.ts`) and copies help images into `public/`.

## Path aliases

`@/` → `src/`, `~/` → repo root (configured in both `vite.config.ts` and `tsconfig.app.json`). Always use `@/` for `src` imports. ESLint enforces `import/order` (alphabetized, grouped, newlines between groups) — lint failures are often just import ordering.

## Architecture

### Data layer: the request → API → model pipeline
All server communication flows through three layers, and crossing them involves an automatic key-case transformation that is the single most important thing to understand here:

1. **`src/lib/services/request.ts`** — low-level `fetch` wrappers: `request`, `requestBlob`, `streamRequest`. Handles auth headers (`apa_token` / `apa_user_token` cookies), 401 token-refresh-and-retry, and centralized error-message mapping.
2. **`src/lib/services/api.ts`** — the `API` object: one method per endpoint. UI/hooks call these, never `request` directly (except auth flows).
3. **`src/models/*`** — Zod schemas + inferred types. Many `API` methods validate responses through `validate(schema, data)` from `src/lib/validate.ts`.

**Case transformation (critical):** the backend speaks `snake_case`; the frontend speaks `camelCase`. `request.ts` automatically decamelizes outgoing request bodies and camelizes incoming responses via `src/lib/services/humps.ts`. Consequences:
- In TS/React code, always use `camelCase` field names; the wire format is converted for you.
- Keys under `data` and `audience`, keys starting with `_` (e.g. `_id`), all-uppercase keys, and `apa_token` are **never transformed**. Pass `skipTransformPaths` / `transformPayload: false` to opt out of transformation for specific paths or whole payloads.
- When something "isn't there" after a fetch, suspect a case-transform mismatch first.

### Server state vs. client state
- **Server state → TanStack Query** (`src/lib/queryClient.ts`, `src/queries/*`, `src/hooks/use*Query*`). `useCrudQuery` (`src/hooks/useCrudQuery.ts`) is the shared hook for paginated/searchable/sortable list endpoints — it owns search/filter/sort/page state and builds the query key. Default page size is `ROWS_PER_PAGE` (10).
- **Client state → Zustand** (`src/stores/*`). Always create stores with the `create` wrapper from `src/lib/zustand-wrappers.ts` (not raw `zustand`), so the store is registered for `resetAllStores()` — called on logout to clear all client state.

### Auth
`src/contexts/Auth.tsx` (`AuthProvider`) wraps the app. JWTs are stored in cookies and decoded client-side (the org/role/feature info is read straight from the token payload via a Zod schema). Cross-cutting auth actions use a DOM `EventTarget` (`authEvents` + `AUTH_EVENTS` in Auth.tsx): `request.ts` dispatches `LOGOUT` / `TOKEN_UPDATED` events rather than importing React. SSO/OAuth helpers live in `src/lib/services/sso.ts`.

### Routing
All routes are declared in `src/App.tsx` (react-router v7, `BrowserRouter`). Three layout groups: public pages, `AuthPagesLayout` (login/register/etc.), and `AuthenticatedLayout` (the app shell — sidebar/nav, gated on the user being authenticated and the organizations query being loaded). Each route sets its `<title>` via `react-helmet-async`.

### Feature flags & route gating
Org-level feature flags come from `useOrganizationFeatureFlags` (`src/hooks/useOrganizationFeatureFlags.ts`), which derives a `Record<string, boolean>` from the current organization. The preferred pattern for a new flag is a **dedicated org-record field** (e.g. `disableAudienceBuilder`) with fallback to the dynamic `features[]` array. `<BlockWhenFlag flag="...">` (`src/components/BlockWhenFlag.tsx`) is the route-level guard — wrap routes in it to redirect away when a flag is set; pair it with hiding the matching sidebar item. The `predactiv-feature-flag` skill documents the full cross-repo flag workflow.

### Provider nesting
`App.tsx` composition order: `BrowserRouter` → `HelmetProvider` → `QueryClientProvider` → `AuthProvider` → `ConfirmDialogProvider` → `MDXContentProvider`. `ConfirmDialog` (`src/contexts/ConfirmDialog.tsx`) provides an imperative confirm-dialog API.

### UI conventions
- **Styling:** Tailwind (`tailwind.config.js`) with `class-variance-authority` for variants and `tailwind-merge`/`cn`. Headless UI + Radix primitives. Brand colors like `royal-light` are defined in the Tailwind config.
- **Reusable primitives** live flat in `src/components/` (`Button`, `Modal`, `Input`, etc.); page-specific UI lives under `src/pages/`. Feature modules with their own logic live under `src/features/` (e.g. `insights`).
- **Charts:** visx + d3 (`src/lib/chartUtils.tsx`). **Exports:** PPTX via `src/lib/pptx-export/`, CSV via `src/lib/csv-export/`.
- **MDX:** `.md`/`.mdx` files are compiled as MDX (see `vite.config.ts`); used for help articles and the changelog.

## Code style
Prettier enforced (`.prettierrc`): 2-space indent, double quotes, semicolons, `printWidth` 80, `trailingComma: es5`. The ESLint config treats unused vars as errors **except** identifiers ending in `Schema` (Zod schemas are intentionally kept). TypeScript is `strict` with `noUnusedLocals`/`noUnusedParameters`.

## Conventions worth following
- Add a new endpoint as a method on `API` in `api.ts`, back it with a Zod model in `src/models/`, and consume it via a TanStack Query hook — don't call `request` from components.
- Reach for `useCrudQuery` for any new paginated list view rather than re-implementing search/sort/pagination state.
- When adding a Zustand store, use the local `create` wrapper so logout resets it.
