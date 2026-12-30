"""
Zapis rezultatov MPI programa nazaj v MongoDB.

Prebere rezultati.h5 (polje "razredi", ena stevilka na okno) in okna.csv,
ki ga naredi izvoz.py, ter vsaki vadbi doda seznam dogodkov (polje "events").

Zagon: python uvoz.py --mapa podatki
"""
import argparse
import csv
import os
import sys
from datetime import datetime, timezone

import h5py
import numpy as np
from bson import ObjectId
from pymongo import MongoClient, UpdateOne

from izvoz import OKNO

# 0 mirovanje, 1 hoja, 2 tek, 3 vzpon
RAZREDI = ["idle", "walk", "run", "climb"]


def preberi(pot_h5, pot_okna):
    """Prebere rezultate in okna ter preveri, da spadajo skupaj."""
    with h5py.File(pot_h5, "r") as f:
        if "razredi" not in f:
            raise ValueError('v datoteki h5 ni polja "razredi"')
        razredi = f["razredi"][...]
    with open(pot_okna, newline="") as f:
        okna = list(csv.DictReader(f))

    if razredi.ndim != 1 or not np.issubdtype(razredi.dtype, np.integer):
        raise ValueError('polje "razredi" mora biti enodimenzionalno in celostevilsko')
    if len(razredi) != len(okna):
        raise ValueError(f"stevilo rezultatov ({len(razredi)}) in oken ({len(okna)}) ni enako")
    if len(razredi) and (razredi.min() < 0 or razredi.max() >= len(RAZREDI)):
        raise ValueError(f"razredi morajo biti med 0 in {len(RAZREDI) - 1}")
    return razredi.tolist(), okna


def zdruzi(razredi, okna):
    """Zaporedna okna z istim razredom zdruzi v en dogodek. Vrne {workout_id: dogodki}."""
    vadbe = {}
    for razred, okno in zip(razredi, okna):
        dogodki = vadbe.setdefault(okno["workout_id"], [])
        zacetek = int(okno["zacetek"])
        vrsta = RAZREDI[razred]
        if dogodki and dogodki[-1]["type"] == vrsta:
            dogodki[-1]["end"] = zacetek + OKNO
        else:
            dogodki.append({"type": vrsta, "start": zacetek, "end": zacetek + OKNO})
    return vadbe


def v_datum(sekunde):
    return datetime.fromtimestamp(sekunde, timezone.utc)


def shrani(zbirka, vadbe):
    """Dogodke zapise v bazo. Ponovni zagon jih samo prepise. Vrne stevilo najdenih vadb."""
    ukazi = []
    for workout_id, dogodki in vadbe.items():
        events = [{"type": d["type"], "start": v_datum(d["start"]), "end": v_datum(d["end"])} for d in dogodki]
        ukazi.append(UpdateOne({"_id": ObjectId(workout_id)}, {"$set": {"events": events}}))
    return zbirka.bulk_write(ukazi, ordered=False).matched_count if ukazi else 0


def main():
    p = argparse.ArgumentParser(description="Zapis rezultatov v MongoDB")
    p.add_argument("--mongo", default=os.environ.get("MONGODB_URI", "mongodb://localhost:27017/BurnItDB"))
    p.add_argument("--mapa", default="podatki", help="mapa z rezultati.h5 in okna.csv")
    a = p.parse_args()

    try:
        razredi, okna = preberi(os.path.join(a.mapa, "rezultati.h5"), os.path.join(a.mapa, "okna.csv"))
    except (OSError, ValueError) as e:
        sys.exit(f"Napaka: {e}")

    vadbe = zdruzi(razredi, okna)
    baza = MongoClient(a.mongo, serverSelectionTimeoutMS=5000).get_default_database()
    najdene = shrani(baza.workouts, vadbe)
    print(f"Posodobljenih vadb: {najdene}, dogodkov: {sum(map(len, vadbe.values()))}, oken: {len(razredi)}")
    if najdene < len(vadbe):
        print(f"Opozorilo: {len(vadbe) - najdene} vadb ni vec v bazi.")


if __name__ == "__main__":
    main()
