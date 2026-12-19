#!/usr/bin/env bash
# Hostinger sunucusunda çalıştırılır — git pull, build, tablo ensure, restart.
set -euo pipefail

DEPLOY_PATH="${DEPLOY_PATH:-$HOME/domains/duzceradikal.com/public_html/rdkhaber}"
BRANCH="${DEPLOY_BRANCH:-main}"

echo "==> Deploy path: $DEPLOY_PATH"
cd "$DEPLOY_PATH"

if [[ -f .env.production.local ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env.production.local
  set +a
elif [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

PERSIST_UPLOADS="${UPLOAD_DIR:-$HOME/domains/duzceradikal.com/rdkhaber-uploads}"
export UPLOAD_DIR="$PERSIST_UPLOADS"
mkdir -p "$PERSIST_UPLOADS"

salvage_uploads() {
  local src="$1"
  if [[ -d "$src" ]]; then
    echo "==> Upload yedek: $src -> $PERSIST_UPLOADS"
    cp -an "$src"/. "$PERSIST_UPLOADS"/ || true
  fi
}

# git reset public/uploads'u silmez; yine de dağınık kökleri kalıcı dizine al.
salvage_uploads "$DEPLOY_PATH/public/uploads"
salvage_uploads "$HOME/rdkhaber-uploads"
salvage_uploads "$DEPLOY_PATH/../rdkhaber-uploads"

if [[ -f .env.production.local ]] && ! grep -q '^UPLOAD_DIR=' .env.production.local; then
  printf '\nUPLOAD_DIR=%s\n' "$PERSIST_UPLOADS" >> .env.production.local
fi

echo "==> Git pull ($BRANCH)"
git fetch origin "$BRANCH"
git reset --hard "origin/$BRANCH"

salvage_uploads "$DEPLOY_PATH/public/uploads"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL tanımlı değil (.env veya .env.production.local)." >&2
  exit 1
fi

echo "==> npm ci"
# .env içinde NODE_ENV=production olsa bile build için devDependencies gerekli olabilir
npm ci --include=dev

echo "==> npm run build"
npm run build

echo "==> Tablo ensure"
node scripts/ensure-all-tables.mjs

echo "==> Demo seçim (yoksa)"
node scripts/seed-demo-election.mjs

echo "==> ads.txt sync"
node scripts/sync-ads-txt.mjs

if [[ -n "${HOSTINGER_RESTART_CMD:-}" ]]; then
  echo "==> Restart"
  eval "$HOSTINGER_RESTART_CMD"
else
  echo "==> Restart atlandı (HOSTINGER_RESTART_CMD tanımlı değil)"
fi

echo "==> Deploy tamamlandı"
