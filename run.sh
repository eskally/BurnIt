#!/bin/bash
echo "Zagon vseh Docker storitev (docker-compose up -d)..."
docker-compose up -d

echo "Čakam 10 sekund, da se storitve inicializirajo..."
sleep 10

# Zažene mobilno aplikacijo v Expo Go načinu 
echo "Zagon mobilne aplikacije v Expo Go načinu..."
cd NPO/BurnItMobileApp

# Funkcija za čiščenje ob izhodu (Ctrl+C)
cleanup() {
  echo ""
  echo "Ustavljam Expo server..."
  pkill -f "expo"  # ustavi expo proces
  cd ../..         # vrni se v root projekta
  echo "Ustavljam vse Docker storitve (docker-compose down)..."
  docker-compose down
  exit 0
}

trap cleanup SIGINT

npx expo start --go

# Če se expo zaključi, pokliče cleanup
cleanup