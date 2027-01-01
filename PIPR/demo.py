"""
Doda demo vadbo z znanim potekom, da lahko preverimo, ali jo MPI program pravilno razvrsti.

Zagon: python demo.py email@primer.si            doda vadbo (ponovni zagon jo zamenja)
       python demo.py email@primer.si --pokazi   izpise, kaj je program ugotovil
       python demo.py email@primer.si --izbrisi  izbrise demo vadbo
"""
import argparse
import math
import os
import random
import sys
from datetime import datetime, timedelta, timezone

from pymongo import MongoClient

OZNAKA = "pipr-demo"  # po tej oznaki demo vadbo locimo od pravih
ZACETEK = (46.5640, 15.6480)  # Mestni park Maribor
METROV_NA_STOPINJO = 111195
NAJMANJSI_PREMIK = 3  # metri, manjse premike mobilna aplikacija preskoci

# (razred, trajanje v s, hitrost m/s, koraki na sekundo, dvig m/s)
DELI = [
    ("walk", 300, 1.35, 1.8, 0),
    ("idle", 120, 0, 0, 0),
    ("run", 300, 2.9, 2.7, 0),
    ("climb", 180, 1.1, 1.7, 0.2),
    ("walk", 180, 1.35, 1.8, 0),
]
IMENA = {"idle": "mirovanje", "walk": "hoja", "run": "tek", "climb": "vzpon"}


def naredi_vadbo(zacetek, nakljucno):
    """Vrne vadbo, kot bi jo poslala mobilna aplikacija."""
    dolzina = sum(trajanje * hitrost for _, trajanje, hitrost, _, _ in DELI)
    lat, lon = ZACETEK
    pot = koraki = 0.0
    visina = 270.0
    sekunda, zadnja, route = 0, None, []

    def dodaj_tocko(hitrost):
        nonlocal zadnja
        cas = zacetek + timedelta(seconds=sekunda)
        route.append({
            "lat": lat, "lon": lon, "speed": round(hitrost, 2), "steps": round(koraki),
            "alt": round(visina + nakljucno.gauss(0, 0.5), 1),  # GPS visina vedno malo niha
            "timestamp": cas.strftime("%Y-%m-%dT%H:%M:%S.000Z"),
        })
        zadnja = pot

    dodaj_tocko(0)
    for _, trajanje, hitrost, koraki_s, dvig in DELI:
        for _ in range(trajanje):
            v = hitrost * nakljucno.uniform(0.9, 1.1)
            smer = 2 * math.pi * pot / dolzina  # pot je krog
            lat += v * math.cos(smer) / METROV_NA_STOPINJO
            lon += v * math.sin(smer) / METROV_NA_STOPINJO / math.cos(math.radians(lat))
            pot += v
            koraki += koraki_s * nakljucno.uniform(0.9, 1.1)
            visina += dvig
            sekunda += 1
            if pot - zadnja >= NAJMANJSI_PREMIK:
                dodaj_tocko(v)
    if route[-1]["steps"] != round(koraki) or pot != zadnja:
        dodaj_tocko(0)

    return {
        "clientId": OZNAKA, "type": "run", "title": "Demo vadba za PIPR",
        "duration": sekunda, "steps": round(koraki), "distance": round(pot / 1000, 3),
        "elevationGain": round(sum(trajanje * dvig for _, trajanje, _, _, dvig in DELI)),
        "startedAt": zacetek, "timestamp": zacetek + timedelta(seconds=sekunda), "route": route,
    }


def ura(sekunde):
    return f"{int(sekunde) // 60:02d}:{int(sekunde) % 60:02d}"


def pokazi(vadba):
    """Izpise, kaj smo pripravili in kaj je ugotovil program."""
    print("Pripravljeno:")
    zacetek = 0
    for razred, trajanje, *_ in DELI:
        print(f"  {ura(zacetek)}-{ura(zacetek + trajanje)}  {IMENA[razred]}")
        zacetek += trajanje
    print("Ugotovil program:")
    for d in vadba.get("events") or []:
        od, do = [(d[k] - vadba["startedAt"]).total_seconds() for k in ("start", "end")]
        print(f"  {ura(od)}-{ura(do)}  {IMENA[d['type']]}")
    if not vadba.get("events"):
        print("  vadba se ni obdelana, pozeni zazeni.sh")


def main():
    p = argparse.ArgumentParser(description="Demo vadba za PIPR")
    p.add_argument("email", help="email obstojecega uporabnika")
    p.add_argument("--mongo", default=os.environ.get("MONGODB_URI", "mongodb://localhost:27017/BurnItDB"))
    izbira = p.add_mutually_exclusive_group()
    izbira.add_argument("--pokazi", action="store_true", help="izpisi rezultat")
    izbira.add_argument("--izbrisi", action="store_true", help="izbrisi demo vadbo")
    a = p.parse_args()

    baza = MongoClient(a.mongo, serverSelectionTimeoutMS=5000).get_default_database()
    uporabnik = baza.users.find_one({"email": a.email.strip().lower()}, {"weightKg": 1})
    if not uporabnik:
        sys.exit(f"Napaka: uporabnik {a.email} ne obstaja")
    demo = {"userId": uporabnik["_id"], "clientId": OZNAKA}

    if a.izbrisi:
        print("Izbrisanih demo vadb:", baza.workouts.delete_one(demo).deleted_count)
    elif a.pokazi:
        vadba = baza.workouts.find_one(demo)
        if not vadba:
            sys.exit("Napaka: demo vadbe ni v bazi")
        pokazi(vadba)
    else:
        trajanje = sum(d[1] for d in DELI)
        zacetek = datetime.now(timezone.utc).replace(microsecond=0) - timedelta(seconds=trajanje)
        vadba = naredi_vadbo(zacetek, random.Random(1))  # vedno enaka vadba
        vadba["userId"] = uporabnik["_id"]
        vadba["calories"] = round(0.9 * uporabnik.get("weightKg", 70) * vadba["distance"])  # groba ocena
        baza.workouts.replace_one(demo, vadba, upsert=True)
        print(f"Dodana demo vadba: {vadba['distance']} km, {vadba['steps']} korakov, {ura(trajanje)}")


if __name__ == "__main__":
    main()
