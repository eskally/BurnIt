"""
Izvoz vadb iz MongoDB v CSV.

Naredi dve datoteki:
  vadbe.csv - ena vrstica na sekundo vadbe (vhod za MPI program)
  okna.csv  - kateri vadbi pripada posamezno okno (za zapis rezultatov nazaj v bazo)

Zagon: python izvoz.py --mapa podatki
"""
import argparse
import csv
import os
from datetime import datetime

import numpy as np
from pymongo import MongoClient

OKNO = 30  # sekund v enem oknu
NAJDALJSA_VADBA = 24 * 3600  # daljse vadbe imajo skoraj gotovo napacen cas


def cas(niz):
    """ISO zapis casa pretvori v sekunde."""
    return datetime.fromisoformat(niz.replace("Z", "+00:00")).timestamp()


def razdalja(a, b):
    """Razdalja med dvema GPS tockama v metrih (haversine)."""
    lat1, lon1, lat2, lon2 = np.radians([a["lat"], a["lon"], b["lat"], b["lon"]])
    h = np.sin((lat2 - lat1) / 2) ** 2 + np.cos(lat1) * np.cos(lat2) * np.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371000 * np.arcsin(np.sqrt(h))


def uredi_tocke(route):
    """Vrne pare (cas, tocka) brez neuporabnih tock in s strogo narascajocim casom."""
    tocke = []
    for t in route or []:
        if t.get("lat") is None or t.get("lon") is None or not t.get("timestamp"):
            continue
        try:
            s = cas(t["timestamp"])
        except ValueError:
            continue
        if not tocke or s > tocke[-1][0]:
            tocke.append((s, t))
    return tocke


def vsota_korakov(tocke, pot, skupaj):
    """Koliko korakov je bilo narejenih do vsake tocke."""
    if any(t.get("steps") is not None for _, t in tocke):
        koraki, zadnji = [], 0
        for _, t in tocke:
            zadnji = max(zadnji, t.get("steps") or 0)
            koraki.append(zadnji)
        return np.array(koraki, dtype=float)
    # stare vadbe imajo samo skupno stevilo, zato ga razdelimo glede na prehojeno pot
    if pot[-1] == 0:
        return np.zeros(len(tocke))
    return pot / pot[-1] * (skupaj or 0)


def po_sekundah(vadba):
    """Vadbo pretvori v tabelo (hitrost m/s, koraki, visina m), ena vrstica na sekundo.

    Dolzina je vedno veckratnik okna, da v enem oknu nikoli nista dve vadbi.
    Vrne (zacetek, tabela) ali None, ce je vadba prekratka ali ima napacen cas.
    """
    tocke = uredi_tocke(vadba.get("route"))
    if len(tocke) < 2:
        return None
    zacetek = tocke[0][0]
    t = np.array([s - zacetek for s, _ in tocke])
    n = int(t[-1]) // OKNO * OKNO
    if n == 0 or n > NAJDALJSA_VADBA:
        return None

    pot = np.cumsum([0.0] + [razdalja(a, b) for (_, a), (_, b) in zip(tocke, tocke[1:])])
    koraki = vsota_korakov(tocke, pot, vadba.get("steps"))

    # vrednosti med GPS tockami dobimo z linearno interpolacijo
    meje = np.arange(n + 1)
    hitrost = np.diff(np.interp(meje, t, pot))
    koraki_s = np.diff(np.interp(meje, t, koraki))

    z_visino = [(s - zacetek, p["alt"]) for s, p in tocke if p.get("alt") is not None]
    if z_visino:
        tv, v = zip(*z_visino)
        visina = np.interp(meje[:-1], tv, v)
    else:
        visina = np.zeros(n)
    return int(zacetek), np.column_stack([hitrost, koraki_s, visina])


def izvozi(vadbe, mapa):
    """Zapise vadbe.csv in okna.csv. Vrne (stevilo vadb, stevilo oken, preskocene)."""
    os.makedirs(mapa, exist_ok=True)
    st_vadb = okno = preskocene = 0
    with open(os.path.join(mapa, "vadbe.csv"), "w", newline="") as f1, \
            open(os.path.join(mapa, "okna.csv"), "w", newline="") as f2:
        podatki, okna = csv.writer(f1, lineterminator="\n"), csv.writer(f2, lineterminator="\n")
        podatki.writerow(["user_id", "ts", "hitrost", "koraki", "visina"])
        okna.writerow(["okno", "workout_id", "zacetek"])
        for vadba in vadbe:
            rezultat = po_sekundah(vadba)
            if rezultat is None:
                preskocene += 1
                continue
            zacetek, tabela = rezultat
            for i, (h, k, v) in enumerate(tabela.tolist()):
                if i % OKNO == 0:
                    okna.writerow([okno, vadba["_id"], zacetek + i])
                    okno += 1
                podatki.writerow([vadba["userId"], zacetek + i, f"{h:.3f}", f"{k:.3f}", f"{v:.1f}"])
            st_vadb += 1
    return st_vadb, okno, preskocene


def main():
    p = argparse.ArgumentParser(description="Izvoz vadb iz MongoDB v CSV")
    p.add_argument("--mongo", default=os.environ.get("MONGODB_URI", "mongodb://localhost:27017/BurnItDB"))
    p.add_argument("--mapa", default="podatki", help="kam se zapiseta vadbe.csv in okna.csv")
    a = p.parse_args()

    baza = MongoClient(a.mongo, serverSelectionTimeoutMS=5000).get_default_database()
    vadbe = baza.workouts.find({}, {"userId": 1, "steps": 1, "route": 1}).sort("_id", 1)
    st_vadb, okna, preskocene = izvozi(vadbe, a.mapa)
    print(f"Izvozenih vadb: {st_vadb}, oken: {okna}, vrstic: {okna * OKNO}, preskocenih: {preskocene}")


if __name__ == "__main__":
    main()
