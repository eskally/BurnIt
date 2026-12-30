/*
 * Vzporedna klasifikacija vadb z MPI.
 *
 * Rank 0 prebere vadbe.csv in okna po 30 sekund razdeli med procese.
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

void izpisi_proces(int rank, int st_mojih) {
    char racunalnik[MPI_MAX_PROCESSOR_NAME];
    int dolzina;
    MPI_Get_processor_name(racunalnik, &dolzina);
    std::printf("Proces %d na %s: %d oken\n", rank, racunalnik, st_mojih);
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
    izpisi_proces(rank, moji.size() / VREDNOSTI);
    return 0;
}

int main(int argc, char** argv) {
    MPI_Init(&argc, &argv);
    int izhod = zazeni(argc, argv);
    MPI_Finalize();
    return izhod;
}
