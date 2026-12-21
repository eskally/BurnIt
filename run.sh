#!/bin/bash
# Zažene vse storitve v Dockerju in mobilno aplikacijo (Expo).
set -e
cd "$(dirname "$0")"

echo "▶ Zaganjam Docker storitve …"
docker compose up -d --build

echo "▶ Čakam, da se storitve zaženejo …"
for i in {1..30}; do
  curl -sf http://localhost:5001/health >/dev/null && break
  sleep 2
done
echo "✓ Backend:   http://localhost:5001"
echo "✓ Spletna:   http://localhost:3000"
echo "✓ Face ID:   http://localhost:5003/health"

cleanup() {
  echo ""
  echo "▶ Ustavljam Docker storitve …"
  docker compose down
  exit 0
}
trap cleanup SIGINT

# Mobilna aplikacija potrebuje LOCAL_IP iz korenske .env datoteke
grep "^LOCAL_IP=" .env > NPO/BurnItMobileApp/.env
cd NPO/BurnItMobileApp
[ -d node_modules ] || npm install
npx expo start

cleanup
