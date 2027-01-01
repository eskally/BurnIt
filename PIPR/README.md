# PIPR – vzporedna klasifikacija vadb

Program vadbo razdeli na okna po 30 sekund in za vsako okno določi, kaj je uporabnik počel: mirovanje, hoja, tek ali vzpon. Okna so med seboj neodvisna, zato jih lahko več procesov obdela hkrati (MPI).

```
MongoDB → izvoz.py → vadbe.csv → MPI program → rezultati.h5 → uvoz.py → MongoDB
```

| Del | Avtorica | Stanje |
|---|---|---|
| izvoz iz baze in zapis rezultatov (`izvoz.py`, `uvoz.py`) | Ela Škalič | narejeno |
| MPI program v C++ (`mpi/`) | Katja Slekovec | narejeno |
| dokumentacija | Ela Škalič | v delu |

## Uporaba

Potrebuješ Docker in datoteko `.env` v glavni mapi projekta (glej glavni README). Ukaze zaženi v glavni mapi projekta.

Vse tri korake na enem računalniku požene en ukaz (preizkušeno na Macu):

```bash
./PIPR/zazeni.sh
```

Privzeto tečejo 4 procesi, za drugo število ga dodaj na konec, npr. `./PIPR/zazeni.sh 8`. Če kateri korak ne uspe, se skripta ustavi in rezultatov ne zapiše v bazo.

Korake lahko zaženeš tudi posebej:

1. Izvoz vadb iz baze:

   ```bash
   docker compose run --rm pipr izvoz.py
   ```

   V mapi `PIPR/podatki` nastaneta `vadbe.csv` in `okna.csv`.

2. Zagon MPI programa, ki v isto mapo zapiše `rezultati.h5`:

   ```bash
   docker build -t burnit-mpi PIPR/mpi
   docker run --rm -v "${PWD}/PIPR/podatki:/podatki" burnit-mpi
   ```

   V Windows ukaza zaženi v PowerShellu. Za zagon na dveh računalnikih glej spodaj.

3. Zapis rezultatov v bazo:

   ```bash
   docker compose run --rm pipr uvoz.py
   ```

Med 1. in 3. korakom izvoza ne zaganjaj še enkrat, ker se morajo rezultati ujemati z `okna.csv`.

Vadbe, krajše od 30 sekund, se ne izvozijo. Za preizkus lahko obstoječemu uporabniku dodaš demo vadbe:

```bash
docker compose exec backend node scripts/seed-demo.js email@primer.si 60
```

## Demo vadba z znanim potekom

Za preverjanje lahko dodaš umetno vadbo, pri kateri vnaprej vemo, kaj mora program ugotoviti: 5 minut hoje, 2 minuti mirovanja, 5 minut teka, 3 minute vzpona in 3 minute hoje.

```bash
docker compose run --rm --build pipr demo.py email@primer.si
./PIPR/zazeni.sh
docker compose run --rm pipr demo.py email@primer.si --pokazi
```

Zadnji ukaz izpiše pripravljen potek in rezultat programa. Vadbo izbrišeš z `--izbrisi` namesto `--pokazi`.

## Zagon na dveh računalnikih

Potrebuješ dva računalnika v istem omrežju, na obeh Ubuntu 24.04. Lahko ga zaženeš z USB ključa (*Try Ubuntu*), brez namestitve na disk. Uporabniško ime in mapa projekta morata biti na obeh enaka.

1. Na obeh računalnikih prenesi projekt in poženi namestitev. Na drugem napiši `racunalnik2`:

   ```bash
   sudo apt update && sudo apt install -y git
   git clone https://github.com/eskally/BurnIt.git ~/BurnIt
   cd ~/BurnIt/PIPR/mpi
   bash namesti.sh racunalnik1
   ```

   Na koncu se izpiše naslov računalnika. Na USB ključu uporabnik nima gesla, zato ga na drugem računalniku nastavi s `sudo passwd $USER`.

2. Na prvem računalniku vpiši naslov drugega. Skripta nastavi SSH brez gesla, kopira program in naredi `hostfile`:

   ```bash
   bash povezi.sh 192.168.1.20
   ```

3. Na prvem računalniku zaženi program z demo vadbo:

   ```bash
   mpirun -np 4 --hostfile hostfile --map-by node ./klasifikacija ../primer/demo.csv ../podatki/rezultati.h5
   ```

   Vsak proces izpiše ime računalnika, na katerem teče, zato morata biti v izpisu obe imeni. Skupaj mora biti 36 oken: 4 mirovanje, 16 hoja, 10 tek in 6 vzpon.

4. Meritve pri 1, 2, 4 in 8 procesih, rezultat je v `meritve.txt`:

   ```bash
   gunzip -k ../primer/meritve.csv.gz
   python3 meritve.py ../primer/meritve.csv
   ```

5. Pred ugašanjem shrani `meritve.txt` drugam, ker se na USB ključu ob izklopu vse izbriše.

## Datoteke

V mapi `primer` so samo izmišljeni podatki: `demo.csv` je demo vadba z znanim potekom, `meritve.csv.gz` pa velik vzorec za meritve.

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
- Kolesarjenje nima svojega razreda, zato šteje kot tek.
- Hoja ali tek v klanec šteje kot vzpon.

## Testi

```bash
cd PIPR
pip install -r requirements.txt
python -m unittest discover -s testi
```

MPI program (v glavni mapi projekta):

```bash
docker run --rm burnit-mpi make test
```

## Meritve

*(čas in pohitritev pri 1, 2, 4 in 8 procesih – bo dodano)*

## Razdelitev točk

Ela Škalič 50 %, Katja Slekovec 50 %.
