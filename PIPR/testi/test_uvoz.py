import os
import sys
import tempfile
import unittest

import h5py
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from uvoz import preberi, zdruzi  # noqa: E402

OKNA = [
    {"okno": "0", "workout_id": "a", "zacetek": "0"},
    {"okno": "1", "workout_id": "a", "zacetek": "30"},
    {"okno": "2", "workout_id": "a", "zacetek": "60"},
    {"okno": "3", "workout_id": "b", "zacetek": "500"},
]


class TestUvoz(unittest.TestCase):
    def test_zdruzi_zaporedna_okna(self):
        # zadnji dve okni imata isti razred, vendar pripadata razlicnima vadbama
        self.assertEqual(zdruzi([1, 1, 2, 2], OKNA), {
            "a": [{"type": "walk", "start": 0, "end": 60}, {"type": "run", "start": 60, "end": 90}],
            "b": [{"type": "run", "start": 500, "end": 530}],
        })

    def preberi_umetne(self, razredi, ime="razredi"):
        with tempfile.TemporaryDirectory() as mapa:
            h5, okna = os.path.join(mapa, "rezultati.h5"), os.path.join(mapa, "okna.csv")
            with h5py.File(h5, "w") as f:
                f.create_dataset(ime, data=razredi)
            with open(okna, "w") as f:
                f.write("okno,workout_id,zacetek\n" + "".join(",".join(o.values()) + "\n" for o in OKNA))
            return preberi(h5, okna)

    def test_prebere_rezultate(self):
        self.assertEqual(self.preberi_umetne(np.array([0, 1, 2, 3], dtype="int32")), ([0, 1, 2, 3], OKNA))

    def test_zavrne_napacne_rezultate(self):
        for razredi in ([0, 1, 2], [0, 1, 2, 4], [0, 1, 2, -1], [0.5, 1, 2, 3], [[0, 1], [2, 3]]):
            with self.assertRaises(ValueError):
                self.preberi_umetne(np.array(razredi))
        with self.assertRaises(ValueError):
            self.preberi_umetne(np.array([0, 1, 2, 3]), ime="drugo")


if __name__ == "__main__":
    unittest.main()
