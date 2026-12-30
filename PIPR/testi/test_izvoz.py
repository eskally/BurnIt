import csv
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from izvoz import OKNO, izvozi, po_sekundah  # noqa: E402

METER = 1 / 111194.93  # priblizno en meter v stopinjah zemljepisne sirine


def tocka(sekunda, metri, **ostalo):
    cas = f"2026-01-01T10:{sekunda // 60:02d}:{sekunda % 60:02d}.000Z"
    return {"lat": 46.5 + metri * METER, "lon": 15.6, "timestamp": cas, **ostalo}


class TestIzvoz(unittest.TestCase):
    def test_hitrost_koraki_in_visina(self):
        # 60 sekund po 3 m/s, 2 koraka na sekundo, 10 m vzpona
        vadba = {"route": [tocka(0, 0, steps=0, alt=200), tocka(60, 180, steps=120, alt=210)]}
        _, tabela = po_sekundah(vadba)
        self.assertEqual(tabela.shape, (60, 3))
        self.assertAlmostEqual(tabela[:, 0].mean(), 3, places=2)
        self.assertAlmostEqual(tabela[:, 1].sum(), 120)
        self.assertAlmostEqual(tabela[30, 2], 205)

    def test_stara_vadba_razdeli_skupne_korake(self):
        # prvih 30 s hoja, drugih 30 s mirovanje: vsi koraki morajo biti v prvem delu
        vadba = {"steps": 50, "route": [tocka(0, 0), tocka(30, 45), tocka(60, 45)]}
        _, tabela = po_sekundah(vadba)
        self.assertAlmostEqual(tabela[:30, 1].sum(), 50)
        self.assertAlmostEqual(tabela[30:, 1].sum(), 0)

    def test_dolzina_je_veckratnik_okna(self):
        _, tabela = po_sekundah({"route": [tocka(0, 0), tocka(100, 100)]})
        self.assertEqual(len(tabela), 90)

    def test_neuporabne_vadbe(self):
        self.assertIsNone(po_sekundah({"route": []}))
        self.assertIsNone(po_sekundah({"route": [tocka(0, 0), tocka(20, 30)]}))
        self.assertIsNone(po_sekundah({"route": [tocka(0, 0), {**tocka(0, 5), "timestamp": "2027-01-01T10:00:00Z"}]}))
        self.assertIsNone(po_sekundah({"route": [tocka(0, 0), {**tocka(1, 5), "timestamp": "napaka"}]}))

    def test_okna_se_ujemajo_z_vadbami(self):
        vadbe = [
            {"_id": "a", "userId": "u1", "route": [tocka(0, 0), tocka(70, 70)]},
            {"_id": "b", "userId": "u2", "route": []},
            {"_id": "c", "userId": "u1", "route": [tocka(0, 0), tocka(30, 30)]},
        ]
        with tempfile.TemporaryDirectory() as mapa:
            self.assertEqual(izvozi(vadbe, mapa), (2, 3, 1))
            with open(os.path.join(mapa, "vadbe.csv")) as f:
                vrstice = list(csv.DictReader(f))
            with open(os.path.join(mapa, "okna.csv")) as f:
                okna = list(csv.DictReader(f))
        self.assertEqual([o["workout_id"] for o in okna], ["a", "a", "c"])
        self.assertEqual(len(vrstice), 3 * OKNO)
        for i, o in enumerate(okna):
            self.assertEqual(vrstice[i * OKNO]["ts"], o["zacetek"])


if __name__ == "__main__":
    unittest.main()
