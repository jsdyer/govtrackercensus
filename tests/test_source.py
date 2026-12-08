import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import unittest
from source import domain,classify,sanitize_url
class CensusTests(unittest.TestCase):
 def test_private_suffix_and_subdomains(self):self.assertEqual(domain('a.github.io'),'a.github.io');self.assertEqual(domain('a.gov.bc.ca'),'gov.bc.ca')
 def test_tag_delivery_is_not_analytics(self):self.assertEqual(classify('www.googletagmanager.com')[1],'tag delivery');self.assertIsNone(classify('cdn.example.org'))
 def test_query_credentials_are_not_retained(self):self.assertEqual(sanitize_url('https://example.org/a?token=secret#private'),'https://example.org/a')

class SampleTests(unittest.TestCase):
 def test_hosts_are_serial_and_all_sites_scheduled_once(self):
  import json
  from urllib.parse import urlsplit
  from source import ROOT,batches
  sites=json.loads((ROOT/'config/sites.json').read_text())
  self.assertEqual(len(sites),len({s['id'] for s in sites}))
  self.assertEqual(len(sites),len({s['url'] for s in sites}))
  self.assertTrue(all(s['url'].startswith('https://') for s in sites))
  groups=batches(sites)
  self.assertEqual(len(groups),4)
  self.assertCountEqual([s for group in groups for s in group],sites)
  owners={}
  for index,group in enumerate(groups):
   for site in group:
    host=urlsplit(site['url']).hostname.removeprefix('www.')
    self.assertEqual(owners.setdefault(host,index),index)
