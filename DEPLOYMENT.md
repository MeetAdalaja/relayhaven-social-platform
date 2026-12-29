# RelayHaven deployment runbook

This release uses a single Linux host with Docker Compose, a persistent SQLite/libSQL file and three Node services behind Caddy. It retains the existing TanStack Start, gRPC, Drizzle and pnpm monorepo. The web apps are SSR applications, not static sites: do not publish only their client bundles to a static hosting service.

## Preflight

- Node 22.12+ / pnpm 9.15.0; system `protoc` (Debian/Ubuntu: `apt install protobuf-compiler`).
- Docker Engine with the Compose V2 plugin on the deployment host.
- Two DNS records pointing to that host (e.g., `social.example.com` and `admin.example.com`), with inbound HTTPS/HTTP ports 443/80.
- Keep the API/gRPC ports private. Compose only publishes the reverse proxy. The client-to-API network deliberately uses plaintext gRPC inside the private Docker network; if crossing hosts, set up a TLS-terminating gRPC endpoint and configure `GRPC_TLS=true` on the clients.
- Configure perimeter rate limits and access restrictions for the admin hostname before a broad public launch. The API also applies a basic single-instance authentication rate limit; it isn't a distributed abuse-prevention system.

## Build and validate before merging

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
pnpm smoke
```

The smoke script creates its own temporary database, migrates and seeds it, starts the API and both built SSR apps with production settings, checks the health/login pages and exercises real gRPC operations for signup, posting, likes, bookmarks, privacy, reporting, moderation and banned sessions. It needs ports 3000, 3001 and 3002 and 50051 free. It does not touch your development or production database.

The repo also contains earlier Playwright suites; some administrative assertions were written against the old mocked screens. Rebaseline those tests against the current live-data UI before using the full browser suite as a release gate.

## Deploy

```bash
cp .env.example .env
# Generate THREE independent secrets; copy the outputs into .env:
openssl rand -hex 32
openssl rand -hex 32
openssl rand -hex 32
# Fill PUBLIC_DOMAIN and ADMIN_DOMAIN, restrict access to .env.
chmod 600 .env
docker compose config --quiet
docker compose build api
docker compose up -d
docker compose ps
docker compose logs --tail=100 api
```

The API applies checked-in migrations before binding HTTP/gRPC. The database lives in the named `db` volume. Caddy obtains TLS certificates for configured domains; secure, HTTP-only, SameSite cookies are enforced in production. The API's signing key is not passed to either web service. The API is executed via Node's TSX import hook from the validated source workspace; the user/admin services execute Nitro's production server output.

Do not run `db:seed` in production: it creates known development passwords and is blocked in production mode.

## Bootstrap the legitimate administrator

1. Register your own account on the public app using a unique strong password.
2. On the deployment host, run:

```bash
docker compose exec api pnpm --filter @relayhaven/api admin:promote your-email@example.com
```

3. Sign into the admin hostname with the same account. No admin password is checked into the repo. Role checks occur at the API and already-issued tokens are rejected for banned or deleted users.

## Operations and launch checklist

- Confirm both hostnames serve HTTPS, sign up with a throwaway user, publish/edit/delete a post, follow another account, like/bookmark, report content, validate admin review and audit trail, and test a banned account.
- Restrict the admin hostname with an identity-aware proxy or network allowlist where possible. Configure public signup abuse prevention, monitoring and appropriate privacy/terms before promoting beyond a portfolio/demo audience.
- Keep the database on a persistent local volume; do not scale the API horizontally against separate SQLite files. Back up the database consistently using SQLite's backup mechanism or stop the API before snapshotting the volume. Restore-test backups before launch.
- For updates, take a backup, build the new image, run Compose and verify health. To roll back a schema-changing release, restore the matching database backup. Never remove the volume with `docker compose down -v` unless you intend to delete all data.
- Rotate secrets on compromise; doing so invalidates existing sessions. Keep them out of Git and client build-time environment.

## Known boundaries

This is a single-instance, portfolio-ready architecture, not a claim of high-scale production readiness. Reposts, content warnings, mention autocomplete, persistent composer drafts, full infinite scrolling/keyboard navigation, standardized gRPC errors/traces, distributed rate limiting, email verification/password recovery and comprehensive browser regression coverage remain follow-up work. Admin lists display the latest 100 records per view; add server-driven pagination before operating a large community.
