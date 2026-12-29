# Free personal demo: Vercel + Turso

This deployment is intended for a small, non-commercial portfolio demonstration. Neither plan has a fixed trial expiry; limits and providers' terms may change. Avoid upgrading or adding payment details. Free plans do not guarantee uptime or no cold starts. Keep Docker Compose as the fallback.

## Architecture

Both TanStack Start apps are deployed independently to Vercel Hobby. Their server functions dispatch the existing generated protobuf client calls in-process, using the same handlers, validation and role checks as the standalone gRPC server. No public internal RPC gateway is required. Both apps use the same remote Turso/libSQL database. The Docker mode still uses the standalone gRPC server.

## 1. Database

1. Create a free Turso account and database at https://turso.tech/.
2. Obtain its database URL (prefer the HTTPS endpoint if available) and database authentication token.
3. In a trusted local terminal with Node 22+, pnpm 9.15.0, and the repository checked out, install dependencies with `pnpm install --frozen-lockfile`.
4. Set the variables securely in your shell (do not commit tokens or put them in client-prefixed variables):

```bash
read -rp 'Database URL: ' DATABASE_URL
read -rsp 'Database auth token: ' DATABASE_AUTH_TOKEN; echo
export DATABASE_URL DATABASE_AUTH_TOKEN
pnpm --filter @relayhaven/api db:migrate
```

Run migrations once before each deployment that changes the schema, never on every serverless invocation. Do not seed production.

## 2. Vercel projects

Create two Hobby projects by importing the same GitHub repository, with the following settings.

| Setting | User | Admin |
|---|---|---|
| Root Directory | apps/client-user | apps/client-admin |
| Project name (example) | relayhaven-social | relayhaven-admin |
| Framework | Other | Other |
| Node.js | 22.x | 22.x |
| Production branch | main | main |

Keep files outside root directory accessible. Use the repository's checked-in `vercel.json` build and install commands. Nitro generates Vercel Build Output API artifacts. No separate output directory override is needed.

Set **server-only production environment variables** in each project. Generate three independent random secrets locally (`openssl rand -hex 32`).

| Variable | User | Admin |
|---|---|---|
| DATABASE_URL | Same remote URL | Same remote URL |
| DATABASE_AUTH_TOKEN | Same Turso token | Same Turso token |
| GRPC_JWT_SECRET | Same shared JWT secret | Same shared JWT secret |
| SESSION_SECRET | Unique user cookie secret | Not needed |
| ADMIN_SESSION_SECRET | Not needed | Unique admin cookie secret |
| RELAYHAVEN_TRANSPORT | local | local |

Do not reuse production DB credentials in preview deployments. Do not place tokens in VITE_ or other client-exposed variables. Select Production only unless you have an isolated preview database and separate secrets.

Click Deploy on both projects. They receive automatic HTTPS and a free Vercel subdomain.

## 3. Admin bootstrap

Register normally at the public URL. From the trusted terminal where database credentials are set, promote the intended account:

```bash
pnpm --filter @relayhaven/api admin:promote you@example.com
```

Sign in at the admin URL. Verify non-admin accounts cannot access protected operations. Share only the public URL.

## 4. Verify

- Check public page, registration/login/logout, posting, comments, likes, bookmarks, follows and reporting.
- Confirm admin report review, user moderation and audit logs.
- Redeploy and confirm data persists; verify user and admin read the same records.
- Test first request after inactivity and quota behavior. Free hosting can throttle or suspend a project.
- Monitor both provider dashboards. Keep periodic secure database exports; do not share or commit backups.

## 5. Portability

Docker Compose retains private gRPC networking and file-backed SQLite. See DEPLOYMENT.md. If free plans change, redeploy that architecture on a compatible machine or choose another managed provider. This is a portfolio demo, not an uptime-guaranteed paid production service.
