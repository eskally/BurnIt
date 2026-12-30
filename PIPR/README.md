# PIPR – vzporedna klasifikacija vadb

Program vadbo razdeli na okna po 30 sekund in za vsako okno določi, kaj je uporabnik počel: mirovanje, hoja, tek ali vzpon. Okna so med seboj neodvisna, zato jih lahko več procesov obdela hkrati (MPI).

```
MongoDB → izvoz.py → vadbe.csv → MPI program → rezultati.h5 → uvoz.py → MongoDB
```

| Del | Avtorica | Stanje |
|---|---|---|
| izvoz iz baze in zapis rezultatov (`izvoz.py`, `uvoz.py`) | Ela Škalič | narejeno |
| MPI program v C++ | Katja Slekovec | v delu |
| dokumentacija | Ela Škalič | v delu |

## Uporaba

Potrebuješ Docker in datoteko `.env` v glavni mapi projekta (glej glavni README). Ukaze zaženi v glavni mapi projekta.

1. Izvoz vadb iz baze:

   ```bash
   docker compose run --rm pipr izvoz.py
   ```

   V mapi `PIPR/podatki` nastaneta `vadbe.csv` in `okna.csv`.

2. Zagon MPI programa, ki v isto mapo zapiše `rezultati.h5`. *(navodila bodo dodana, ko bo program končan)*

3. Zapis rezultatov v bazo:

   ```bash
   docker compose run --rm pipr uvoz.py
   ```

Med 1. in 3. korakom izvoza ne zaganjaj še enkrat, ker se morajo rezultati ujemati z `okna.csv`.

Vadbe, krajše od 30 sekund, se ne izvozijo. Za preizkus lahko obstoječemu uporabniku dodaš demo vadbe:

```bash
docker compose exec backend node scripts/seed-demo.js email@primer.si 60
```

## Datoteke

**vadbe.csv** – vhod za MPI program, ena vrstica na sekundo

| Stolpec | Pomen |
|---|---|
| `user_id` | uporabnik |
| `ts` | čas v sekundah (Unix) |
| `hitrost` | hitrost v m/s |
| `koraki` | število korakov v tej sekundi (lahko decimalno) |
| `visina` | nadmorska višina v metrih |

Prva vrstica je glava. Vsakih 30 vrstic je eno okno. Dolžina vadbe je vedno večkratnik 30, zato v enem oknu nikoli nista dve vadbi.

**okna.csv** – za vsako okno pove, kateri vadbi pripada in kdaj se začne (`okno, workout_id, zacetek`). Potrebuje jo samo `uvoz.py`.

**rezultati.h5** – rezultat MPI programa. Vsebuje celoštevilsko polje `razredi`, ena vrednost na okno, v istem vrstnem redu kot v `vadbe.csv`:

| Vrednost | Dogodek | V bazi |
|---|---|---|
| 0 | mirovanje | `idle` |
| 1 | hoja | `walk` |
| 2 | tek | `run` |
| 3 | vzpon | `climb` |

V bazi zaporedna enaka okna združimo in shranimo v polje `events` pri vadbi:

```json
{ "type": "run", "start": "2026-09-03T10:18:05Z", "end": "2026-09-03T10:28:35Z" }
```

## Omejitve

- Telefon ne shrani točke vsako sekundo, zato vmesne vrednosti izračunamo z linearno interpolacijo.
- Starejše vadbe imajo samo skupno število korakov. Razdelimo jih glede na prehojeno pot, zato so le ocena.
- Zadnjih nekaj sekund vadbe (manj kot eno okno) se ne obdela.
- Premor med vadbo je večinoma videti kot mirovanje.

## Testi

```bash
cd PIPR
pip install -r requirements.txt
python -m unittest discover -s testi
```

## Meritve

*(čas in pohitritev pri 1, 2, 4 in 8 procesih – bo dodano)*

## Razdelitev točk

*(dogovor med članicama – bo dodano)*
