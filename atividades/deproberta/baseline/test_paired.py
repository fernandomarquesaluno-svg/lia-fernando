import json
import hashlib
import unittest
from pathlib import Path

import numpy as np
from sklearn.metrics import f1_score

from paired import SOURCE, analyze, macro, majority


class TestPairs(unittest.TestCase):
    def test_individual_pairs(self):
        data = json.loads(SOURCE.read_bytes())
        cm = np.array(data['results']['tfidf_logistic']['test']['confusion_matrix'])
        y, pred = np.divmod(np.repeat(np.arange(9), cm.ravel()), 3)
        control = np.ones_like(y)
        for x, matrix in [(pred, cm), (control, majority(cm))]:
            self.assertAlmostEqual(macro(matrix), f1_score(y, x, average='macro'))
        self.assertEqual(((pred == y) & (control != y)).sum(), 593)
        self.assertEqual(((pred != y) & (control == y)).sum(), 814)
        data['results']['majority']['test']['confusion_matrix'][0] = [1, 227, 0]
        with self.assertRaises(ValueError):
            analyze(data)

    def test_output(self):
        raw = SOURCE.read_bytes()
        expected = json.loads(Path(__file__).with_name('paired.json').read_bytes())
        self.assertEqual(expected.pop('source_sha256'), hashlib.sha256(raw).hexdigest())
        self.assertEqual(analyze(json.loads(raw)), expected)
