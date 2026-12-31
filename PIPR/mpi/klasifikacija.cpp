/*
 * Vzporedna klasifikacija vadb z MPI.
 *
 * Rank 0 prebere vadbe.csv in okna po 30 sekund razdeli med procese.
 * Vsak proces za svoja okna doloci razred: mirovanje, hoja, tek ali vzpon.
 *
 * Prevajanje: mpicxx -O2 -Wall -Wextra -o klasifikacija klasifikacija.cpp
 * Zagon:      mpirun -np 4 ./klasifikacija vadbe.csv
 */
#include <mpi.h>

#include <climits>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <stdexcept>
#include <string>
#include <vector>

const int OKNO = 30;    // sekund (vrstic) v enem oknu
const int STOLPCI = 3;  // hitrost, koraki, visina
const int VREDNOSTI = OKNO * STOLPCI;  // stevil v enem oknu
const int NAPAKA = -1;  // rank 0 jo poslje namesto stevila oken
const std::string GLAVA = "user_id,ts,hitrost,koraki,visina";

const int MIROVANJE = 0, HOJA = 1, TEK = 2, VZPON = 3;
const int RAZREDI = 4;  // stevilo razredov

// Meje za razvrscanje (hitrost v m/s, koraki na minuto, dvig v metrih)
const double NIZKA_HITROST = 0.5;  // pod to mejo GPS ne loci mirovanja od hoje v prostoru
const double MALO_KORAKOV = 30;
const double HITROST_KOLESA = 2.5;
const double HITROST_TEKA = 2.1;
const double KORAKI_TEKA = 140;
const double NAJMANJSI_DVIG = 2;
const int DEL_OKNA = 10;  // sekund na zacetku in koncu okna, iz katerih racunamo dvig

struct Vrstica {
    std::string user_id;
    long long ts;
    float vrednosti[STOLPCI];
};

// Eno vrstico CSV razbije na stolpce. Vrne false, ce vrstica ni pravilna.
bool preberi_vrstico(const std::string& besedilo, Vrstica& vrstica) {
    size_t vejica = besedilo.find(',');
    if (vejica == 0 || vejica == std::string::npos) return false;
    vrstica.user_id = besedilo.substr(0, vejica);

    // strtoll in strtof v "konec" zapiseta, kje se je stevilo koncalo
    const char* zacetek = besedilo.c_str() + vejica + 1;
    char* konec;
    vrstica.ts = std::strtoll(zacetek, &konec, 10);
    if (konec == zacetek) return false;

    for (float& vrednost : vrstica.vrednosti) {
        if (*konec != ',') return false;
        zacetek = konec + 1;
        vrednost = std::strtof(zacetek, &konec);
        if (konec == zacetek || !std::isfinite(vrednost)) return false;
    }
    return *konec == '\0';  // za visino ne sme biti nicesar vec
}

// Prebere CSV. V "podatki" zapise vsa okna eno za drugim, vrne stevilo oken.
int preberi_csv(const std::string& pot, std::vector<float>& podatki) {
    std::ifstream datoteka(pot);
    if (!datoteka) throw std::runtime_error("datoteke " + pot + " ni mogoce odpreti");

    std::string besedilo;
    if (!std::getline(datoteka, besedilo) || besedilo != GLAVA)
        throw std::runtime_error("prva vrstica mora biti " + GLAVA);

    Vrstica prejsnja, vrstica;
    long long st_vrstic = 0;
    while (std::getline(datoteka, besedilo)) {
        std::string mesto = "vrstica " + std::to_string(st_vrstic + 2);  // +2 zaradi glave
        if (!preberi_vrstico(besedilo, vrstica))
            throw std::runtime_error(mesto + " ni pravilna");
        if (vrstica.vrednosti[0] < 0 || vrstica.vrednosti[1] < 0)
            throw std::runtime_error(mesto + " ima negativno hitrost ali korake");
        // luknja v casu ali drug uporabnik pomeni, da sta v oknu dve vadbi
        if (st_vrstic % OKNO != 0 &&
            (vrstica.user_id != prejsnja.user_id || vrstica.ts != prejsnja.ts + 1))
            throw std::runtime_error(mesto + " ne spada v isto okno kot prejsnja");
        podatki.insert(podatki.end(), vrstica.vrednosti, vrstica.vrednosti + STOLPCI);
        prejsnja = vrstica;
        st_vrstic++;
    }
    if (datoteka.bad()) throw std::runtime_error("branje datoteke " + pot + " ni uspelo");
    if (st_vrstic % OKNO != 0)
        throw std::runtime_error("stevilo vrstic (" + std::to_string(st_vrstic) +
                                 ") ni veckratnik " + std::to_string(OKNO));
    // MPI_Scatterv steje z int, zato vec stevil ne moremo poslati naenkrat
    if (podatki.size() > INT_MAX) throw std::runtime_error("datoteka je prevelika");
    return st_vrstic / OKNO;
}

// Izracuna, koliko oken dobi vsak proces in pri katerem oknu zacne.
void razdeli(int st_oken, int st_procesov, std::vector<int>& stevila, std::vector<int>& zacetki) {
    int naslednje = 0;
    for (int i = 0; i < st_procesov; i++) {
        // ostanek dobijo prvi procesi, zato je razlika najvec eno okno
        stevila[i] = st_oken / st_procesov + (i < st_oken % st_procesov ? 1 : 0);
        zacetki[i] = naslednje;
        naslednje += stevila[i];
    }
}

// Vsakemu procesu poslje njegova okna. Vrne okna tega procesa.
std::vector<float> razdeli_podatke(const std::vector<float>& vsi, const std::vector<int>& stevila,
                                   const std::vector<int>& zacetki, int rank) {
    // MPI steje posamezna stevila, ne oken
    std::vector<int> stevila_f, zacetki_f;
    for (size_t i = 0; i < stevila.size(); i++) {
        stevila_f.push_back(stevila[i] * VREDNOSTI);
        zacetki_f.push_back(zacetki[i] * VREDNOSTI);
    }
    std::vector<float> moji(stevila_f[rank]);
    MPI_Scatterv(vsi.data(), stevila_f.data(), zacetki_f.data(), MPI_FLOAT,
                 moji.data(), stevila_f[rank], MPI_FLOAT, 0, MPI_COMM_WORLD);
    return moji;
}

// Doloci razred enega okna. Velja prvo pravilo, ki ustreza.
int klasificiraj(const float* okno) {
    double hitrost = 0, koraki = 0, zacetna_visina = 0, koncna_visina = 0;
    for (int i = 0; i < OKNO; i++) {
        const float* sekunda = okno + i * STOLPCI;
        hitrost += sekunda[0] / OKNO;
        koraki += sekunda[1] * 60 / OKNO;  // na minuto
        // povprecje vec sekund omili nihanje GPS visine
        if (i < DEL_OKNA) zacetna_visina += sekunda[2] / DEL_OKNA;
        if (i >= OKNO - DEL_OKNA) koncna_visina += sekunda[2] / DEL_OKNA;
    }

    // v prostoru je hitrost nizka tudi med hojo, zato morajo biti nizki tudi koraki
    if (hitrost < NIZKA_HITROST && koraki < MALO_KORAKOV) return MIROVANJE;
    // kolo nima svojega razreda, dogovorjeno je, da steje kot tek (tudi v klanec)
    if (hitrost > HITROST_KOLESA && koraki < MALO_KORAKOV) return TEK;
    if (koncna_visina - zacetna_visina >= NAJMANJSI_DVIG) return VZPON;
    if (hitrost >= HITROST_TEKA) return TEK;
    // tek na tekalni stezi: GPS stoji, koraki so hitri
    if (hitrost < NIZKA_HITROST && koraki >= KORAKI_TEKA) return TEK;
    return HOJA;
}

std::vector<int> klasificiraj_vsa(const std::vector<float>& podatki) {
    std::vector<int> razredi(podatki.size() / VREDNOSTI);
    for (size_t i = 0; i < razredi.size(); i++) razredi[i] = klasificiraj(&podatki[i * VREDNOSTI]);
    return razredi;
}

void izpisi_proces(int rank, const std::vector<int>& razredi) {
    char racunalnik[MPI_MAX_PROCESSOR_NAME];
    int dolzina;
    MPI_Get_processor_name(racunalnik, &dolzina);
    int stevec[RAZREDI] = {0};
    for (int razred : razredi) stevec[razred]++;
    std::printf("Proces %d na %s: %d oken (mirovanje %d, hoja %d, tek %d, vzpon %d)\n", rank, racunalnik,
                (int)razredi.size(), stevec[MIROVANJE], stevec[HOJA], stevec[TEK], stevec[VZPON]);
    std::fflush(stdout);
}

// Glavni del programa. Vrne 0, ce je vse uspelo, sicer 1.
int zazeni(int argc, char** argv) {
    int rank, st_procesov;
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_size(MPI_COMM_WORLD, &st_procesov);

    if (argc != 2) {
        if (rank == 0) std::fprintf(stderr, "Uporaba: mpirun -np 4 ./klasifikacija vadbe.csv\n");
        return 1;
    }

    std::vector<float> vsi;  // napolni ga samo rank 0
    int st_oken = 0;
    if (rank == 0) {
        try {
            st_oken = preberi_csv(argv[1], vsi);
        } catch (const std::exception& e) {
            std::fprintf(stderr, "Napaka: %s\n", e.what());
            st_oken = NAPAKA;
        }
    }

    // tudi napako posljemo vsem, sicer bi ostali procesi cakali v neskoncnost
    MPI_Bcast(&st_oken, 1, MPI_INT, 0, MPI_COMM_WORLD);
    if (st_oken == NAPAKA) return 1;

    std::vector<int> stevila(st_procesov), zacetki(st_procesov);
    razdeli(st_oken, st_procesov, stevila, zacetki);
    std::vector<float> moji = razdeli_podatke(vsi, stevila, zacetki, rank);
    std::vector<int> moji_razredi = klasificiraj_vsa(moji);
    izpisi_proces(rank, moji_razredi);
    return 0;
}

int main(int argc, char** argv) {
    MPI_Init(&argc, &argv);
    int izhod = zazeni(argc, argv);
    MPI_Finalize();
    return izhod;
}
