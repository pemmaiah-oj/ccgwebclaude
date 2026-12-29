# Cauvery College, Gonikoppal (affiliated to Kodagu University)
Phase 1, stage 1: workspace, database schema, access rules, health API.
Not yet built: login, sessions, TOTP, Super Admin bootstrap, audit writes, admin web app.

## Run locally (Node 22, pnpm 10, Docker)
    cp .env.example .env    # set the password in both places
    cp .env apps/api/.env
    docker compose up -d
    pnpm install
    pnpm --filter @cc/api exec prisma generate
    pnpm --filter @cc/api db:migrate
    pnpm build
    pnpm --filter @cc/api db:seed
    # set BOOTSTRAP_ADMIN_EMAIL, _NAME and _PASSWORD in your shell, then:
    pnpm --filter @cc/api db:bootstrap
    pnpm --filter @cc/api start    # GET http://localhost:4000/api/v1/health

Checks: `pnpm lint && pnpm typecheck && pnpm test`.
Work on `develop`. Production must serve the college domain over HTTPS only.

Database tests run only when TEST_DATABASE_URL points to an empty, disposable, migrated database.
If you already created your own `init` migration from stage 1: back up, keep yours, delete `20261229000000_init`, then migrate.
No endpoint requires sign-in yet; the access services have no HTTP callers.
