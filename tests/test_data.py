import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from validate import DATA, read, load, check, taxonomy
from build_manifest import build, offline_script


class DataTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.groups = load()
        cls.tax = taxonomy()

    def test_manifest(self):
        self.assertEqual(build(self.groups), read(DATA / 'manifest.json'))

    def test_offline_data(self):
        expected = offline_script(self.groups, build(self.groups))
        self.assertEqual(expected, (DATA / 'offline.js').read_text('utf8'))

    def test_coverage(self):
        domains = self.tax['domains']
        roots = {k for k, (_, parents) in domains.items() if not parents}
        self.assertEqual(len(roots), 16)
        used = {d for terms in self.groups.values() for t in terms for d in t['domains']}
        self.assertGreaterEqual(len(used - roots), 140)
        self.assertEqual(roots, {domains[d][1][0] for d in used if domains[d][1]})

    def test_schema(self):
        t = next(iter(self.groups.values()))[0]
        for change in [dict(definition='x'), dict(zh=''), dict(types=[]), dict(domains=['unknown']), dict(id=' ')]:
            with self.assertRaises(ValueError):
                check(t | change, self.tax)

    def test_types(self):
        self.assertGreaterEqual(len(self.tax['types']), 36)
        self.assertEqual(len(self.tax['letters']), 27)
