import gzip
import sys
import tempfile
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from history_page import compact, series


class HistoryBuild(unittest.TestCase):
    def test_unavailable_has_no_observations(self):
        row = dict(id='a', title='A', jurisdiction='BC', url='https://example.org',
                   status='navigation_failed')
        self.assertEqual(compact(row), row)
        ok = compact(dict(row, status='ok', services=['A', 'A'], third_party_domains=[],
                          cookies=[dict(name='x', value='private')]))
        self.assertEqual(ok['cookie'], ['x'])
        self.assertEqual(ok['service'], ['A'])
        self.assertNotIn('private', str(ok))

    def test_reject_mismatched_archive(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'capture').write_bytes(gzip.compress(b'{}'))
            with self.assertRaisesRegex(ValueError, 'checksum'):
                series(root, [dict(file='capture', sha256='bad', captured_at='2026')])
