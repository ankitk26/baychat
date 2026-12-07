- use pnpm for all script runs
- never run build
- use the Shadcn components without modifying them too much
- do not run fmt or lint script after every single change
- one tsx file should have only one component logic

# Monorepo layout

- `apps/web` — TanStack Start app. Own package.json/tsconfig. `components.json` lives here, so run the shadcn CLI from `apps/web`.
- `packages/backend` (`@baychat/backend`) — `convex/` + `confect/`. Shared helpers live in `packages/backend/confect/lib`.
- `packages/config` (`@baychat/config`) — shared `tsconfig.base.json`.
- Path aliases: `~/*` → `apps/web/src/*`, `@backend/*` → `packages/backend/confect/lib/*`, `@confect/*` → `packages/backend/confect/*`, `@convex/*` → `packages/backend/convex/*`.
- Scripts: `pnpm dev` (app + convex), `pnpm dev:web`, `pnpm dev:convex`, `pnpm types` (both packages), `pnpm lint`, `pnpm fmt`.
