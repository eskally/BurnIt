"""
Izmeri cas MPI programa na dveh racunalnikih pri 1, 2, 4 in 8 procesih.

Podatke ponovi 100-krat, ker je sicer racunanje prekratko za meritev.
Izpise tabeli za README in ju shrani v meritve.txt.
Zagon: python3 meritve.py ../podatki/vadbe.csv
"""
import os
import re
import statistics
import subprocess
import sys
import tempfile

import h5py

PROCESI = [1, 2, 4, 8]
KROGI = 5
PONOVITVE = 100
DELI = ["branje", "razdelitev", "racunanje", "zbiranje", "zapis"]


def povecaj(vhod, izhod, ponovitve):
    """Vrstice vadb zapise veckrat zapored, glavo samo enkrat."""
    with open(vhod, "rb") as f:
        glava = f.readline()
        vrstice = f.read()
    with open(izhod, "wb") as f:
        f.write(glava)
        for _ in range(ponovitve):
            f.write(vrstice)


def preberi_case(izpis):
    """Iz izpisa programa prebere case posameznih delov."""
    casi = {}
    for del_programa in DELI:
        casi[del_programa] = float(re.search(del_programa + r" ([\d.]+)", izpis).group(1))
    casi["skupaj"] = sum(casi.values())
    return casi


def zazeni(st_procesov, csv, h5):
    # --map-by node: procese izmenicno deli med racunalnika
    # --bind-to none: racunalnik ima lahko manj jeder kot procesov
    ukaz = ["mpirun", "-np", str(st_procesov), "--hostfile", "hostfile", "--map-by", "node",
            "--bind-to", "none", "./klasifikacija", csv, h5]
    return subprocess.run(ukaz, check=True, text=True, stdout=subprocess.PIPE).stdout


def naredi_tabeli(meritve):
    """Iz casov vseh krogov naredi tabelo median in tabelo pohitritev."""
    mediane = {}
    for st, krogi in meritve.items():
        mediane[st] = {d: statistics.median(k[d] for k in krogi) for d in DELI + ["skupaj"]}

    vrstice = ["| Procesi | Branje | Razdelitev | Računanje | Zbiranje | Zapis | Skupaj |",
               "|---|---|---|---|---|---|---|"]
    for st, m in mediane.items():
        vrstice.append(f"| {st} | " + " | ".join(f"{m[d]:.4f}" for d in DELI + ["skupaj"]) + " |")
    vrstice += ["", "| Procesi | Pohitritev računanja | Pohitritev skupaj |", "|---|---|---|"]
    for st, m in mediane.items():
        racunanje = mediane[1]["racunanje"] / m["racunanje"]
        skupaj = mediane[1]["skupaj"] / m["skupaj"]
        vrstice.append(f"| {st} | {racunanje:.2f} | {skupaj:.2f} |")
    # README uporablja decimalno vejico
    return "\n".join(vrstice).replace(".", ",")


def main():
    if len(sys.argv) not in (2, 3):
        sys.exit("Uporaba: python3 meritve.py vadbe.csv [ponovitve]")
    if not os.path.exists("hostfile"):
        sys.exit("Napaka: ni datoteke hostfile, najprej zazeni povezi.sh")
    ponovitve = int(sys.argv[2]) if len(sys.argv) == 3 else PONOVITVE

    meritve = {st: [] for st in PROCESI}
    razredi = {}
    with tempfile.TemporaryDirectory() as mapa:
        csv, h5 = os.path.join(mapa, "veliko.csv"), os.path.join(mapa, "rezultati.h5")
        povecaj(sys.argv[1], csv, ponovitve)
        # stevila procesov menjamo v vsakem krogu, da motnja ne zadene samo enega
        for krog in range(1, KROGI + 1):
            for st in PROCESI:
                print(f"krog {krog}/{KROGI}, procesov {st}", flush=True)
                izpis = zazeni(st, csv, h5)
                meritve[st].append(preberi_case(izpis))
                with h5py.File(h5) as f:
                    razredi[st] = f["razredi"][:].tolist()
                if razredi[st] != razredi[1]:
                    sys.exit(f"Napaka: pri {st} procesih so razredi drugacni")

    besedilo = f"Oken: {len(razredi[1])}, krogov: {KROGI}\n\n{izpis}\n{naredi_tabeli(meritve)}\n"
    with open("meritve.txt", "w", encoding="utf-8") as f:
        f.write(besedilo)
    print("\n" + besedilo)


if __name__ == "__main__":
    main()
