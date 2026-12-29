# Cauvery College, Gonikoppal (affiliated to Kodagu University)
Phase 1, stage 1: workspace, database schema, access rules, health API.
Not yet built: login, sessions, TOTP, Super Admin bootstrap, audit writes, admin web app.

## Run locally (Node 22, pnpm 10, Docker)
    cp .env.example .env    # set the password in both places
    cp .env apps/api/.env
    docker compose up -d
    pnpm install
    cd apps/api
    pnpm db:migrate --create-only --name init
    cat prisma/audit_append_only.sql >> prisma/migrations/*_init/migration.sql
    pnpm db:migrate
    cd ../.. && pnpm build
    pnpm --filter @cc/api db:seed
    pnpm --filter @cc/api start    # GET http://localhost:4000/api/v1/health

Checks: `pnpm lint && pnpm typecheck && pnpm test`.
Work on `develop`. Production must serve the college domain over HTTPS only.
