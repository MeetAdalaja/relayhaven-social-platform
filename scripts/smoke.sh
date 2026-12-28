#!/usr/bin/env bash
set -euo pipefail
# Run only against a disposable seeded database, never production data.
export NODE_ENV=development
DIR=$(mktemp -d)
export DATABASE_URL="file:$DIR/smoke.db"
export GRPC_JWT_SECRET=smoke-only-grpc-secret-not-for-production
export SESSION_SECRET=smoke-only-user-secret-not-for-production
export ADMIN_SESSION_SECRET=smoke-only-admin-secret-not-for-production
pnpm --filter @relayhaven/api db:migrate
pnpm --filter @relayhaven/api db:seed
export NODE_ENV=production
pids=()
cleanup() {
  for pid in "${pids[@]}"; do kill -- "-$pid" 2>/dev/null || true; done
  rm -rf "$DIR"
}
trap cleanup EXIT
setsid pnpm --filter @relayhaven/api start >"$DIR/api.log" 2>&1 & pids+=("$!")
setsid env PORT=3000 HOST=127.0.0.1 pnpm --filter @relayhaven/client-user start >"$DIR/user.log" 2>&1 & pids+=("$!")
setsid env PORT=3002 HOST=127.0.0.1 pnpm --filter @relayhaven/client-admin start >"$DIR/admin.log" 2>&1 & pids+=("$!")
for url in http://127.0.0.1:3001/health http://127.0.0.1:3000/ http://127.0.0.1:3002/login; do
  ready=false
  for i in {1..60}; do if curl -fsS "$url" >/dev/null 2>&1; then ready=true; break; fi; sleep 1; done
  if [[ "$ready" != true ]]; then cat "$DIR"/*.log; exit 1; fi
done
if ! pnpm --filter @relayhaven/client-user exec node --import tsx scripts/smoke.ts; then cat "$DIR"/*.log; exit 1; fi
