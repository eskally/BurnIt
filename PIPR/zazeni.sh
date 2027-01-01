#!/bin/bash
# Požene vse korake na enem računalniku: izvoz iz baze, MPI program in zapis v bazo.
#
# Zagon: ./PIPR/zazeni.sh      (4 procesi)
#        ./PIPR/zazeni.sh 8    (8 procesov)
set -e
cd "$(dirname "$0")/.."

procesi=${1:-4}
if ! [[ $procesi =~ ^[1-9][0-9]*$ ]]; then
  echo "Uporaba: ./PIPR/zazeni.sh [število procesov]" >&2
  exit 1
fi

echo "▶ Pripravljam programe …"
docker compose build -q pipr
docker build -q -t burnit-mpi PIPR/mpi >/dev/null

# stari rezultati ne smejo v bazo, če MPI program ne uspe
rm -f PIPR/podatki/rezultati.h5

echo "▶ 1/3 Izvoz vadb iz baze"
docker compose run --rm pipr izvoz.py

echo "▶ 2/3 MPI program, procesov: $procesi"
# --oversubscribe: procesov je lahko več kot jeder
docker run --rm -v "$PWD/PIPR/podatki:/podatki" burnit-mpi \
  mpirun --oversubscribe -np "$procesi" ./klasifikacija /podatki/vadbe.csv /podatki/rezultati.h5

echo "▶ 3/3 Zapis rezultatov v bazo"
docker compose run --rm pipr uvoz.py

echo "✓ Končano"
