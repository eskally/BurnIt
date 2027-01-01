"""
Testi za meritve.py. Ne potrebujejo dveh racunalnikov.

Zagon (v mapi PIPR/mpi): make test
"""
import os
import tempfile
import unittest

import meritve

IZPIS = "Casi v sekundah: branje 8.0, razdelitev 0.5, racunanje {}, zbiranje 0.25, zapis 0.25\n"


class TestMeritve(unittest.TestCase):
    def test_povecaj_glava_je_samo_enkrat(self):
        with tempfile.TemporaryDirectory() as mapa:
            vhod, izhod = os.path.join(mapa, "a.csv"), os.path.join(mapa, "b.csv")
            with open(vhod, "w") as f:
                f.write("glava\n1\n2\n")
            meritve.povecaj(vhod, izhod, 3)
            with open(izhod) as f:
                self.assertEqual(f.read(), "glava\n" + "1\n2\n" * 3)

    def test_preberi_case(self):
        casi = meritve.preberi_case(IZPIS.format("1.0"))
        self.assertEqual(casi["racunanje"], 1)
        self.assertEqual(casi["skupaj"], 10)

    def test_tabela_uporabi_mediano(self):
        # 100 je motnja, mediana jo mora izlociti
        en = [meritve.preberi_case(IZPIS.format(c)) for c in ("1.0", "1.0", "100.0")]
        dva = [meritve.preberi_case(IZPIS.format("0.5"))] * 3
        tabeli = meritve.naredi_tabeli({1: en, 2: dva})
        self.assertIn("| 1 | 8,0000 | 0,5000 | 1,0000 |", tabeli)
        self.assertIn("| 2 | 2,00 | 1,05 |", tabeli)


if __name__ == "__main__":
    unittest.main()
