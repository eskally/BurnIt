"""
Testi MPI programa. Program prevedejo in ga zazenejo z razlicnim stevilom procesov.

Potrebuje OpenMPI, HDF5 in h5py.
Zagon (v mapi PIPR/mpi): python3 -m unittest discover -s testi
"""
import os
import re
import subprocess
import tempfile
import unittest

import h5py

IZVORNA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "klasifikacija.cpp")
GLAVA = "user_id,ts,hitrost,koraki,visina"
RAZREDI = ["mirovanje", "hoja", "tek", "vzpon"]


def vrstice(st_oken):
    return [f"u1,{1000 + i},1.400,1.800,270.0" for i in range(st_oken * 30)]


def okno(hitrost, koraki_min, dvig=0, nihanje=0):
    """Umetno okno: enakomeren dvig, visina pa vsako sekundo skoci za +/- nihanje."""
    return [f"u1,{1000 + i},{hitrost},{koraki_min / 60:.3f},{270 + dvig * i / 29 + nihanje * (-1) ** i:.1f}"
            for i in range(30)]


# (opis, okno, pricakovan razred)
PRIMERI = [
    ("oseba stoji", okno(0.1, 0), "mirovanje"),
    ("stoji, visina GPS niha", okno(0.2, 5, nihanje=2), "mirovanje"),
    ("dvigalo", okno(0.1, 0, dvig=15), "mirovanje"),
    ("hoja v prostoru", okno(0.2, 100), "hoja"),
    ("obicajna hoja", okno(1.4, 110), "hoja"),
    ("hoja, visina GPS niha", okno(1.4, 110, nihanje=2), "hoja"),
    ("hoja, visina GPS odnese za 2 m", okno(1.4, 110, dvig=2), "hoja"),
    ("hoja navzdol", okno(1.4, 110, dvig=-6), "hoja"),
    ("tek", okno(3, 165), "tek"),
    ("tekalna steza", okno(0.2, 165), "tek"),
    ("kolo", okno(6, 0), "tek"),
    ("kolo v klanec", okno(4, 0, dvig=6), "tek"),
    ("hoja v klanec", okno(1.1, 100, dvig=5), "vzpon"),
    ("tek v klanec", okno(2.6, 160, dvig=5), "vzpon"),
]


class TestKlasifikacija(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.zacasna = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.zacasna.cleanup)
        cls.program = os.path.join(cls.zacasna.name, "klasifikacija")
        cls.h5 = os.path.join(cls.zacasna.name, "rezultati.h5")
        hdf5 = subprocess.check_output(["pkg-config", "--cflags", "--libs", "hdf5"], text=True).split()
        subprocess.run(["mpicxx", "-O2", "-Wall", "-Wextra", "-Werror", "-o", cls.program, IZVORNA] + hdf5, check=True)

    def setUp(self):
        # rezultat prejsnjega testa ne sme skriti napake
        if os.path.exists(self.h5):
            os.remove(self.h5)

    def zazeni(self, podatki, procesi, glava=GLAVA, h5=None):
        pot = os.path.join(self.zacasna.name, "vadbe.csv")
        with open(pot, "w") as f:
            f.write("\n".join([glava] + podatki) + "\n")
        return self.zazeni_datoteko(pot, procesi, h5)

    def zazeni_datoteko(self, pot, procesi, h5=None):
        # timeout ujame primer, ko bi kaksen proces cakal v neskoncnost
        return subprocess.run(["mpirun", "--oversubscribe", "-np", str(procesi), self.program, pot, h5 or self.h5],
                              capture_output=True, text=True, timeout=60)

    def preberi_razrede(self):
        with h5py.File(self.h5, "r") as f:
            polje = f["razredi"]
            self.assertEqual((polje.dtype, polje.ndim), ("int32", 1))
            return polje[...].tolist()

    def preveri_delitev(self, st_oken, procesi, pricakovano):
        r = self.zazeni(vrstice(st_oken), procesi)
        self.assertEqual(r.returncode, 0, r.stderr)
        # procesi pisejo hkrati, zato vrstni red izpisa ni dolocen
        izpis = re.findall(r"Proces (\d+) na \S+: (\d+) oken", r.stdout)
        self.assertEqual(sorted((int(p), int(n)) for p, n in izpis), list(enumerate(pricakovano)))
        self.assertEqual(self.preberi_razrede(), [1] * st_oken)  # vsa okna so hoja

    def test_delitev(self):
        self.preveri_delitev(8, 4, [2, 2, 2, 2])
        self.preveri_delitev(10, 4, [3, 3, 2, 2])  # ni deljivo
        self.preveri_delitev(2, 4, [1, 1, 0, 0])   # vec procesov kot oken
        self.preveri_delitev(3, 1, [3])
        self.preveri_delitev(0, 2, [0, 0])         # samo glava

    def test_razredi(self):
        podatki = [vrstica for _, o, _ in PRIMERI for vrstica in o]
        for procesi in (1, 4, 20):  # vrstni red mora biti vedno enak
            r = self.zazeni(podatki, procesi)
            self.assertEqual(r.returncode, 0, r.stderr)
            razredi = self.preberi_razrede()
            self.assertEqual(len(razredi), len(PRIMERI))
            for (opis, _, pricakovan), razred in zip(PRIMERI, razredi):
                with self.subTest(opis, procesi=procesi):
                    self.assertEqual(RAZREDI[razred], pricakovan)

    def test_izpise_case(self):
        r = self.zazeni(vrstice(2), 2)
        for del_programa in ("branje", "razdelitev", "racunanje", "zbiranje", "zapis"):
            self.assertRegex(r.stdout, del_programa + r" \d+\.\d+")

    def test_zapis_ni_mogoc(self):
        r = self.zazeni(vrstice(4), 3, h5="/ni/mape/rezultati.h5")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("Napaka: datoteke /ni/mape/rezultati.h5 ni mogoce ustvariti", r.stderr)

    def test_manjka_argument(self):
        r = subprocess.run(["mpirun", "-np", "2", self.program, "vadbe.csv"], capture_output=True, text=True, timeout=60)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("Uporaba:", r.stderr)

    def preveri_napako(self, r, sporocilo):
        self.assertNotEqual(r.returncode, 0)
        self.assertIn(sporocilo, r.stderr)
        self.assertNotIn("Proces", r.stdout)
        self.assertFalse(os.path.exists(self.h5))  # brez podatkov ni rezultata

    def test_napacna_vrstica(self):
        for slaba in ("", "u1,1005,1.4,1.8", "u1,1005,1.4,1.8,270,5", "u1,1005,abc,1.8,270",
                      "u1,1005,1.4,,270", "u1,1005,nan,1.8,270", ",1005,1.4,1.8,270", "u1,x,1.4,1.8,270"):
            with self.subTest(slaba=slaba):
                podatki = vrstice(2)
                podatki[5] = slaba
                self.preveri_napako(self.zazeni(podatki, 3), "Napaka: vrstica 7 ni pravilna")

    def test_negativne_vrednosti(self):
        for slaba in ("u1,1005,-1,1.8,270", "u1,1005,1.4,-1,270"):
            podatki = vrstice(1)
            podatki[5] = slaba
            self.preveri_napako(self.zazeni(podatki, 3), "vrstica 7 ima negativno")

    def test_dve_vadbi_v_oknu(self):
        for slaba in ("u2,1005,1.4,1.8,270", "u1,9000,1.4,1.8,270"):
            podatki = vrstice(1)
            podatki[5] = slaba
            self.preveri_napako(self.zazeni(podatki, 3), "vrstica 7 ne spada v isto okno")

    def test_napacna_datoteka(self):
        self.preveri_napako(self.zazeni(vrstice(1), 3, glava="a,b,c"), "prva vrstica mora biti")
        self.preveri_napako(self.zazeni(vrstice(2)[:-1], 3), "stevilo vrstic (59) ni veckratnik 30")
        self.preveri_napako(self.zazeni_datoteko("/ni/datoteke.csv", 3), "ni mogoce odpreti")


if __name__ == "__main__":
    unittest.main()
