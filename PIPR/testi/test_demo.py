import os
import random
import sys
import unittest
from datetime import datetime, timezone

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from demo import DELI, naredi_vadbo  # noqa: E402
from izvoz import OKNO, po_sekundah  # noqa: E402


class TestDemo(unittest.TestCase):
    def setUp(self):
        zacetek = datetime(2026, 1, 1, 10, tzinfo=timezone.utc)
        self.vadba = naredi_vadbo(zacetek, random.Random(1))
        _, self.tabela = po_sekundah(self.vadba)

    def test_cela_vadba_se_izvozi(self):
        trajanje = sum(d[1] for d in DELI)
        self.assertEqual(len(self.tabela), trajanje)
        self.assertTrue(all(d[1] % OKNO == 0 for d in DELI))  # v enem oknu je samo en razred

    def test_deli_imajo_pricakovane_vrednosti(self):
        zacetek = 0
        for razred, trajanje, hitrost, koraki, _ in DELI:
            # robove izpustimo, ker se tam dela prelivata
            del_vadbe = self.tabela[zacetek + 10:zacetek + trajanje - 10]
            with self.subTest(razred):
                self.assertAlmostEqual(del_vadbe[:, 0].mean(), hitrost, delta=0.1)
                self.assertAlmostEqual(del_vadbe[:, 1].mean(), koraki, delta=0.1)
            zacetek += trajanje


if __name__ == "__main__":
    unittest.main()
