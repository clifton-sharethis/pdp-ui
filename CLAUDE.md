# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

**pdp-ui** is the React frontend for the Predactiv Data Platform (PDP). It talks to `apa-api` (see companion repo at `/Users/michaelepstein/dev/apa-api`). Node.js 20 is required.

## Commands

```bash
npm run dev        # start local dev server (requires .env with VITE_API_URL)
npm run build      # type-check + vite build (runs prebuild script first)
npm run lint       # eslint
npm run preview    # preview production build locally
```

**Environment setup**: create a `.env` file in the project root:
```
VITE_API_URL=https://platform-api-dev.predactiv.com
```

There are no test commands — this project has no test suite.

## Architecture

### Routing & Layout

Routes are defined in [src/App.tsx](src/App.tsx) using React Router v7. There are two top-level layout branches:
- **Auth pages** (`/login`, `/register`, etc.) — wrapped by `AuthPagesLayout`
- **Authenticated pages** — wrapped by `AuthenticatedLayout` ([src/pages/authenticated/Layout.tsx](src/pages/authenticated/Layout.tsx)), which guards the session via JWT cookies and redirects unauthenticated users

The authenticated area has a sidebar (`src/components/Sidebar/`) and uses `Outlet` for nested routes.

### API Layer

All API calls go through:
1. [src/lib/services/request.ts](src/lib/services/request.ts) — low-level `fetch` wrapper that handles auth headers (`apa_token` + `apa_user_token` cookies), automatic JWT refresh on 401, snake_case ↔ camelCase transformation via humps, and streaming support
2. [src/lib/services/api.ts](src/lib/services/api.ts) — typed API methods (one function per endpoint) using the `request`/`requestBlob`/`streamRequest` helpers
3. [src/queries/](src/queries/) — TanStack Query hooks that call `API.*` methods and manage caching

The API base URL comes from `VITE_API_URL` env var (`getApiUrl()` in request.ts).

### State Management

Two layers:
- **Server state**: TanStack Query (`@tanstack/react-query`) via hooks in `src/queries/` and `src/hooks/`
- **Client state**: Zustand stores in `src/stores/` — `useUserStore` (persisted), `useSidebarStore`, `useInsightsStore`, `useChartSettingsStore`, `useAudienceDeliveryStore`, `useLookalikeModelModalStore`, `usePurchaseBasedDataModalStore`

### Feature Flags

Organization-level feature flags are fetched via `useOrganizationFeatureFlags()` ([src/hooks/useOrganizationFeatureFlags.ts](src/hooks/useOrganizationFeatureFlags.ts)). The `features` array on the org object is reduced into a `Record<string, boolean>` keyed by flag name.

### Data Models

Zod schemas live in [src/models/](src/models/) alongside TypeScript types. Complex models (e.g., `Audience`, `HistoryItem`) have their own subdirectory with multiple files.

### Conversations

The core product flow lives in [src/pages/authenticated/conversation/](src/pages/authenticated/conversation/). A "conversation" is an audience-building session with these tabs:
- `custom-insights/` — analytics dashboard with configurable chart tiles (bar, line, geo map, demographics, US states)
- `audience-delivery/` — delivery configuration
- `taxonomy-audience-delivery/` — taxonomy-based delivery
- `assistant/` — AI assistant panel

Chart visibility and per-chart settings are managed by `useInsightsStore` ([src/stores/use-insights-store.ts](src/stores/use-insights-store.ts)), initialized from the conversation object and synced to the backend.

### `useCrudQuery`

[src/hooks/useCrudQuery.ts](src/hooks/useCrudQuery.ts) is a generic paginated-list hook used throughout the app. It wraps TanStack Query and manages search, sort, filter, and pagination state locally, then passes them as query params to `API.getList()`.

### Help Content

Help pages are MDX files in the `pdp-ui-help-submodule` git submodule (do not edit them here — changes go in the `pdp-ui-help` repo). The `prebuild` script (`scripts/generate-help-routes.js`) scans the submodule and auto-generates route definitions. MDX is rendered via `@mdx-js/react` with a custom provider in `src/providers/MDXProvider.tsx`.

### Path Aliases

`@` resolves to `src/` and `~` resolves to the project root (configured in [vite.config.ts](vite.config.ts)).
